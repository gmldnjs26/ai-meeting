import { randomUUID } from 'node:crypto';

import { z } from 'zod';

import {
  controlSchema,
  createMeetingSchema,
  HOST_ID,
  type Meeting,
  phaseSchema,
  saySchema,
  stanceSchema,
  SUMMARIZER_ID,
  type Turn,
  USER_ID,
} from '@/api/schema';

import { assertKnownModels } from '../agents';
import { config } from '../config';
import { InputError } from '../errors';
import { writeData } from '../files';
import { isAvailable } from '../providers';
import { proposeCandidates, scoreCandidates } from './candidates';
import { checkFacts } from './check';
import { afterCheck, afterDebate, canFinish, nextStep, says } from './flow';
import { chooseHand, collectHands } from './hands';
import { toMarkdown } from './markdown';
import { withoutBold } from './plain-text';
import { planReplySchema, tidyPlan } from './plan';
import {
  closingPrompt,
  handPrompt,
  HOST_SYSTEM,
  hostPrompt,
  sayPrompt,
  SUMMARIZER_SYSTEM,
  summaryPrompt,
  systemFor,
} from './prompts';
import { addTurn, ask, setSpeaking } from './steps';
import { runningMeetings, saveMeeting } from './store';

const text = z.string().trim().min(1);
const hostReplySchema = z.object({
  settled: z.string(),
  text,
  issue: z.string(),
  askTo: z.string(),
  finish: z.boolean(),
});
const sayReplySchema = z.object({
  replyTo: z.string(),
  stance: stanceSchema,
  text,
  askTo: z.string(),
});
const handReplySchema = z.object({
  will: z.number(),
  replyTo: z.string(),
  stance: stanceSchema,
  text: z.string(),
  askTo: z.string(),
});
const closingReplySchema = z.object({ text, changed: z.boolean(), changedBy: z.string() });

const orNull = (value: string) => (value.trim() === '' ? null : value.trim());
const idOf = ({ agents }: Meeting, name: string) =>
  agents.find((a) => a.name === name.trim())?.id ?? null;

async function hostTurn(meeting: Meeting, last: boolean) {
  const seen = meeting.turns.length;
  const first = seen === 0;
  const host = { id: HOST_ID, name: '사회자', ...config().summarizer };
  const prompt = hostPrompt(meeting, config().maxTurns, last);
  const reply = await ask(meeting, host, HOST_SYSTEM, prompt, hostReplySchema);
  const finish = last || (reply.finish && canFinish(meeting.turns));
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

type SayReply = z.infer<typeof sayReplySchema>;

function addSay(
  meeting: Meeting,
  author: string,
  reply: SayReply,
  extra: Pick<Turn, 'seen' | 'alsoRaised'>,
) {
  const target = meeting.turns.find((t) => t.id === reply.replyTo.trim());
  const askTo = idOf(meeting, reply.askTo);
  addTurn(meeting, {
    kind: 'say',
    author,
    text: reply.text,
    stance: reply.stance,
    replyTo: target === undefined || target.author === author ? null : target.id,
    askTo: askTo === author ? null : askTo,
    ...extra,
  });
}

/** 방금 말한 사람을 뺀 모두에게 손을 들지 묻고, 가장 말하고 싶은 사람의 말을 넣는다. 아무도 없으면 false */
async function raisedTurn(meeting: Meeting): Promise<boolean> {
  const seen = meeting.turns.length;
  const last = says(meeting.turns).at(-1)?.author;
  let open = true;
  meeting.raising = [];
  saveMeeting(meeting);
  const asks = meeting.agents
    .filter((a) => a.id !== last)
    .map(async (speaker) => {
      const prompt = handPrompt(meeting, speaker);
      const reply = await ask(meeting, speaker, systemFor(speaker), prompt, handReplySchema);
      const will = reply.text.trim() === '' ? 0 : reply.will;
      if (open && will > 0) meeting.raising?.push(speaker.id);
      saveMeeting(meeting);
      return { ...reply, author: speaker.id, will };
    });
  try {
    const hands = await collectHands(asks, config().handWaitSeconds * 1000);
    const chosen = chooseHand(hands, meeting.turns.slice(0, seen), meeting.agents);
    if (chosen === undefined) return false;
    const alsoRaised = hands.filter((h) => h !== chosen).map((h) => h.author);
    addSay(meeting, chosen.author, chosen, { seen, alsoRaised });
    return true;
  } finally {
    open = false;
    meeting.raising = null;
  }
}

/** 새 쟁점에 아무도 손을 들지 않았을 때 한 사람을 지목해 말하게 한다 */
async function calledTurn(meeting: Meeting, id: string) {
  const seen = meeting.turns.length;
  const speaker = meeting.agents.find((a) => a.id === id);
  if (speaker === undefined) throw new Error('발언자를 찾지 못했어요.');
  setSpeaking(meeting, [id]);
  const prompt = sayPrompt(meeting, speaker);
  const reply = await ask(meeting, speaker, systemFor(speaker), prompt, sayReplySchema);
  addSay(meeting, id, reply, { seen, alsoRaised: [] });
}

async function debate(meeting: Meeting) {
  while (meeting.status === 'debate') {
    const { finishRequested } = meeting;
    const step = nextStep(meeting.turns, meeting.agents, {
      maxTurns: config().maxTurns,
      finishRequested,
    });
    if (step.kind === 'close') {
      meeting.status = afterDebate(meeting.turns, finishRequested);
      return;
    }
    const spoke = step.kind === 'say' && (await raisedTurn(meeting));
    if (step.kind === 'say' && !spoke && !step.canSkip) {
      await calledTurn(meeting, step.fallback);
    } else if (!spoke) {
      // 정리할 때가 됐거나, 이 쟁점에 더 말할 사람이 없다
      setSpeaking(meeting, [HOST_ID]);
      await hostTurn(meeting, step.kind === 'host' && step.last);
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
      const changedBy = idOf(meeting, reply.changedBy);
      addTurn(meeting, {
        kind: 'closing',
        author: speaker.id,
        text: reply.text,
        seen,
        changed: reply.changed,
        changedBy: reply.changed && changedBy !== speaker.id ? changedBy : null,
      });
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
  const reply = await ask(
    meeting,
    summarizer,
    SUMMARIZER_SYSTEM,
    summaryPrompt(meeting),
    planReplySchema,
  );
  const plan = tidyPlan(planReplySchema.parse(withoutBold(reply)), meeting);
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
    if (meeting.status === 'candidates') {
      await proposeCandidates(meeting);
      await scoreCandidates(meeting);
      meeting.status = 'debate';
    }
    // 틀린 사실이 나오면 토론으로 한 번 돌아간다
    while (meeting.status === 'debate' || meeting.status === 'check') {
      if (meeting.status === 'debate') {
        await debate(meeting);
      } else {
        await checkFacts(meeting);
        meeting.status = afterCheck(meeting.turns, meeting.finishRequested);
      }
    }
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
  const { topic, agents, materials, answers } = createMeetingSchema.parse(input);
  assertKnownModels(agents);
  const blocked = agents.find((a) => !isAvailable(a.provider));
  if (blocked) {
    throw new InputError(`${blocked.name}: OPENROUTER_API_KEY가 없어서 Muse를 쓸 수 없어요.`);
  }
  const meeting: Meeting = {
    id: randomUUID(),
    topic,
    createdAt: new Date().toISOString(),
    status: 'candidates',
    agents: agents.map((a, index) => ({ id: `a${index + 1}`, ...a })),
    materials: materials.filter((m) => m.text.trim() !== ''),
    answers: answers.filter((a) => a.answer !== ''),
    proposals: [],
    candidates: [],
    scores: [],
    turns: [],
    usage: [],
    speaking: [],
    raising: null,
    finishRequested: false,
    messages: [],
    ideas: [],
    chat: [],
    chatting: false,
    chatError: null,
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
