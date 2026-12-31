import { randomUUID } from 'node:crypto';

import { z, ZodError } from 'zod';

import {
  controlSchema,
  createMeetingSchema,
  HOST_ID,
  type Meeting,
  type Member,
  phaseSchema,
  planSchema,
  saySchema,
  SUMMARIZER_ID,
  type Turn,
  USER_ID,
} from '@/api/schema';

import { assertKnownModels } from '../agents';
import { config } from '../config';
import { InputError } from '../errors';
import { writeData } from '../files';
import { callerOf, isAvailable } from '../providers';
import { canFinish, nextStep } from './flow';
import { toMarkdown } from './markdown';
import { plainText } from './plain-text';
import {
  closingPrompt,
  HOST_SYSTEM,
  hostPrompt,
  sayPrompt,
  SUMMARIZER_SYSTEM,
  summaryPrompt,
  systemFor,
} from './prompts';
import { runningMeetings, saveMeeting } from './store';

const text = z.string().trim().min(1);
const hostReplySchema = z.object({
  settled: z.string(),
  text,
  issue: z.string(),
  askTo: z.string(),
  finish: z.boolean(),
});
const sayReplySchema = z.object({ replyTo: z.string(), text, askTo: z.string() });
const closingReplySchema = z.object({ text });

type Speaker = Pick<Member, 'id' | 'name' | 'provider' | 'model'>;

const ATTEMPTS = 2;

/** 모델에게 묻고 답을 파싱한다. 발언이 수십 번이라 한 번의 실패로 멈추지 않게 다시 한 번 묻는다 */
async function ask<T>(
  meeting: Meeting,
  speaker: Speaker,
  system: string,
  prompt: string,
  reply: z.ZodType<T>,
): Promise<T> {
  const schema = z.toJSONSchema(reply);
  delete schema.$schema; // 답변 형식에는 필요 없는 메타 정보다
  for (let attempt = 1; ; attempt += 1) {
    try {
      const { answer, usage } = await callerOf(speaker.provider)({
        model: speaker.model,
        system,
        prompt,
        schema,
      });
      // 형식이 틀린 답도 비용은 든다
      meeting.usage.push({
        author: speaker.id,
        provider: speaker.provider,
        model: speaker.model,
        ...usage,
      });
      return reply.parse(answer);
    } catch (error) {
      console.error(`[meetings] ${speaker.name} ${attempt}번째 시도 실패`, error);
      if (attempt < ATTEMPTS) continue;
      const reason =
        error instanceof ZodError ? '답변 형식이 맞지 않아요.' : (error as Error).message;
      throw new Error(`${speaker.name}: ${reason}`);
    }
  }
}

type NewTurn = Pick<Turn, 'kind' | 'author' | 'text' | 'seen'> & Partial<Turn>;

function addTurn(meeting: Meeting, turn: NewTurn) {
  meeting.turns.push({
    replyTo: null,
    askTo: null,
    issue: null,
    settled: null,
    ...turn,
    text: plainText(turn.text),
    id: `t${meeting.turns.length + 1}`,
    at: new Date().toISOString(),
  });
}

function setSpeaking(meeting: Meeting, ids: string[]) {
  meeting.speaking = ids;
  saveMeeting(meeting);
}

const orNull = (value: string) => (value.trim() === '' ? null : value.trim());
const idOf = ({ agents }: Meeting, name: string) =>
  agents.find((a) => a.name === name.trim())?.id ?? null;

async function hostTurn(meeting: Meeting) {
  const seen = meeting.turns.length;
  const first = seen === 0;
  const host = { id: HOST_ID, name: '사회자', ...config().summarizer };
  const prompt = hostPrompt(meeting, config().maxTurns);
  const reply = await ask(meeting, host, HOST_SYSTEM, prompt, hostReplySchema);
  const finish = reply.finish && canFinish(meeting.turns);
  addTurn(meeting, {
    kind: 'host',
    author: HOST_ID,
    text: reply.text,
    seen,
    settled: first ? null : orNull(reply.settled),
    // 새 쟁점이 없으면 토론을 끝낸다는 뜻이다 (flow.ts)
    issue: finish ? null : (orNull(reply.issue) ?? reply.text),
    askTo: finish ? null : idOf(meeting, reply.askTo),
  });
}

async function sayTurn(meeting: Meeting, speaker: Member) {
  const seen = meeting.turns.length;
  const reply = await ask(
    meeting,
    speaker,
    systemFor(speaker),
    sayPrompt(meeting, speaker),
    sayReplySchema,
  );
  const target = meeting.turns.find((t) => t.id === reply.replyTo.trim());
  const askTo = idOf(meeting, reply.askTo);
  addTurn(meeting, {
    kind: 'say',
    author: speaker.id,
    text: reply.text,
    seen,
    replyTo: target === undefined || target.author === speaker.id ? null : target.id,
    askTo: askTo === speaker.id ? null : askTo,
  });
}

async function debate(meeting: Meeting) {
  while (meeting.status === 'debate') {
    const { finishRequested } = meeting;
    const step = nextStep(meeting.turns, meeting.agents, {
      maxTurns: config().maxTurns,
      finishRequested,
    });
    if (step.kind === 'close') {
      meeting.status = 'closing';
      return;
    }
    if (step.kind === 'host') {
      setSpeaking(meeting, [HOST_ID]);
      await hostTurn(meeting);
    } else {
      setSpeaking(meeting, [step.speaker]);
      const speaker = meeting.agents.find((a) => a.id === step.speaker);
      if (speaker === undefined) throw new Error('발언자를 찾지 못했어요.');
      await sayTurn(meeting, speaker);
    }
    setSpeaking(meeting, []);
  }
}

async function closing(meeting: Meeting) {
  // 다시 시도할 때는 이미 말한 참가자를 건너뛴다
  const pending = meeting.agents.filter(
    (a) => !meeting.turns.some((t) => t.kind === 'closing' && t.author === a.id),
  );
  const seen = meeting.turns.length;
  setSpeaking(
    meeting,
    pending.map((a) => a.id),
  );
  const results = await Promise.allSettled(
    pending.map(async (speaker) => {
      const prompt = closingPrompt(meeting, speaker);
      const reply = await ask(meeting, speaker, systemFor(speaker), prompt, closingReplySchema);
      addTurn(meeting, { kind: 'closing', author: speaker.id, text: reply.text, seen });
      setSpeaking(
        meeting,
        meeting.speaking.filter((id) => id !== speaker.id),
      );
    }),
  );
  const failed = results.find((r) => r.status === 'rejected');
  if (failed) throw failed.reason;
  meeting.status = 'summarize';
}

async function summarize(meeting: Meeting) {
  setSpeaking(meeting, [SUMMARIZER_ID]);
  const summarizer = { id: SUMMARIZER_ID, name: '서기', ...config().summarizer };
  const plan = await ask(
    meeting,
    summarizer,
    SUMMARIZER_SYSTEM,
    summaryPrompt(meeting),
    planSchema,
  );
  meeting.result = plan;
  meeting.status = 'done';
  writeData(`${meeting.id}.md`, toMarkdown(meeting, plan));
  setSpeaking(meeting, []);
}

/** 지금 상태에서 끝까지 간다. 이미 돌고 있으면 그쪽이 바뀐 상태를 보고 이어 간다 */
async function run(meeting: Meeting): Promise<void> {
  const running = runningMeetings();
  if (running.has(meeting.id)) return;
  running.add(meeting.id);
  try {
    if (meeting.status === 'debate') await debate(meeting);
    if (meeting.status === 'closing') await closing(meeting);
    if (meeting.status === 'summarize') await summarize(meeting);
  } catch (error) {
    // 답을 기다리는 동안 사용자가 멈췄을 수 있다. 그때는 토론에서 다시 시작한다
    const phase = phaseSchema.safeParse(meeting.status);
    meeting.failedPhase = phase.success ? phase.data : 'debate';
    meeting.status = 'error';
    meeting.errors = [(error as Error).message];
    setSpeaking(meeting, []);
  } finally {
    running.delete(meeting.id);
  }
}

/** 회의를 만들고 바로 돌려준다. 진행은 뒤에서 계속되고 화면은 SSE로 본다 */
export function createMeeting(input: unknown): Meeting {
  const { topic, agents, materials } = createMeetingSchema.parse(input);
  assertKnownModels(agents);
  const blocked = agents.find((a) => !isAvailable(a.provider));
  if (blocked) {
    throw new InputError(`${blocked.name}: OPENROUTER_API_KEY가 없어서 Muse를 쓸 수 없어요.`);
  }
  const meeting: Meeting = {
    id: randomUUID(),
    topic,
    createdAt: new Date().toISOString(),
    status: 'debate',
    agents: agents.map((a, index) => ({ id: `a${index + 1}`, ...a })),
    materials: materials.filter((m) => m.text.trim() !== ''),
    turns: [],
    usage: [],
    speaking: [],
    finishRequested: false,
    messages: [],
    ideas: [],
    errors: [],
  };
  void run(meeting);
  return meeting;
}

const isOpen = ({ status, finishRequested }: Meeting) =>
  (status === 'debate' || status === 'paused') && !finishRequested;

/** 사용자의 말을 대화에 넣는다. 지금 쓰고 있는 답은 그대로 두고 그다음 사람이 답한다 */
export function sayAsUser(meeting: Meeting, input: unknown) {
  if (!isOpen(meeting)) throw new InputError('토론하는 동안에만 말할 수 있어요.');
  const { text } = saySchema.parse(input);
  addTurn(meeting, { kind: 'user', author: USER_ID, text, seen: meeting.turns.length });
  saveMeeting(meeting);
}

export function controlMeeting(meeting: Meeting, input: unknown) {
  const { action } = controlSchema.parse(input);
  if (!isOpen(meeting)) throw new InputError('토론하는 동안에만 쓸 수 있어요.');
  if (action === 'pause') {
    meeting.status = 'paused';
  } else {
    meeting.status = 'debate';
    if (action === 'finish') meeting.finishRequested = true;
  }
  saveMeeting(meeting);
  if (action !== 'pause') void run(meeting);
}

export function retryMeeting(meeting: Meeting) {
  if (meeting.status !== 'error' || meeting.failedPhase === undefined) {
    throw new InputError('다시 시도할 단계가 없어요.');
  }
  meeting.status = meeting.failedPhase;
  meeting.failedPhase = undefined;
  meeting.errors = [];
  void run(meeting);
}
