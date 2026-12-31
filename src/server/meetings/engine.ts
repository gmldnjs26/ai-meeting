import { randomUUID } from 'node:crypto';

import { z, ZodError } from 'zod';

import {
  createMeetingSchema,
  critiqueContentSchema,
  type Idea,
  ideaContentSchema,
  type Meeting,
  type Member,
  messageSchema,
  type Phase,
  pickSchema,
  planSchema,
  proposalContentSchema,
} from '@/api/schema';

import { assertKnownModels } from '../agents';
import { config } from '../config';
import { InputError } from '../errors';
import { writeData } from '../files';
import { callerOf, isAvailable } from '../providers';
import { toMarkdown } from './markdown';
import { promptFor, SUMMARIZER_SYSTEM, systemFor } from './prompts';
import { saveMeeting } from './store';

const CONTENT = {
  ideate: ideaContentSchema,
  critique: critiqueContentSchema,
  refine: proposalContentSchema,
  summarize: planSchema,
} satisfies Record<Phase, z.ZodType>;

function jsonSchemaOf(phase: Phase): object {
  const schema = z.toJSONSchema(CONTENT[phase]);
  delete schema.$schema; // 답변 형식에는 필요 없는 메타 정보다
  return schema;
}

const summarizer = (): Member => ({
  id: 'summarizer',
  name: '서기',
  prompt: '',
  ...config().summarizer,
});

/** 한 단계를 모든 발언자에게 동시에 묻는다. 하나라도 실패하면 false */
async function runPhase(meeting: Meeting, phase: Phase): Promise<boolean> {
  meeting.status = phase;
  meeting.errors = [];
  meeting.failedPhase = undefined;
  const speakers = phase === 'summarize' ? [summarizer()] : meeting.agents;
  // 다시 시도할 때는 이미 답한 참가자를 건너뛴다
  const pending = speakers.filter(
    (s) => !meeting.messages.some((m) => m.phase === phase && m.author === s.id),
  );
  saveMeeting(meeting);

  await Promise.all(
    pending.map(async (speaker) => {
      try {
        const content = await callerOf(speaker.provider)({
          model: speaker.model,
          system: phase === 'summarize' ? SUMMARIZER_SYSTEM : systemFor(speaker),
          prompt: promptFor(phase, meeting, speaker.id),
          schema: jsonSchemaOf(phase),
        });
        const at = new Date().toISOString();
        meeting.messages.push(messageSchema.parse({ phase, author: speaker.id, at, content }));
      } catch (error) {
        console.error(error);
        const reason =
          error instanceof ZodError ? '답변 형식이 맞지 않아요.' : (error as Error).message;
        meeting.errors.push(`${speaker.name}: ${reason}`);
      }
      saveMeeting(meeting);
    }),
  );

  if (meeting.errors.length === 0) return true;
  meeting.status = 'error';
  meeting.failedPhase = phase;
  saveMeeting(meeting);
  return false;
}

/** 순서로 작성자를 짐작하지 못하게 섞고 번호를 붙인다 */
function collectIdeas({ messages }: Meeting): Idea[] {
  return messages
    .flatMap((m) =>
      m.phase === 'ideate' ? m.content.ideas.map((i) => ({ ...i, author: m.author })) : [],
    )
    .map((idea) => ({ idea, order: Math.random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ idea }, index) => ({ id: `I${index + 1}`, ...idea }));
}

async function advance(meeting: Meeting, from: Phase): Promise<void> {
  try {
    if (from === 'ideate' || from === 'critique') {
      if (from === 'ideate') {
        if (!(await runPhase(meeting, 'ideate'))) return;
        meeting.ideas = collectIdeas(meeting);
      }
      if (!(await runPhase(meeting, 'critique'))) return;
      meeting.status = 'pick';
      saveMeeting(meeting);
      return;
    }
    if (from === 'refine' && !(await runPhase(meeting, 'refine'))) return;
    if (!(await runPhase(meeting, 'summarize'))) return;
    const summary = meeting.messages.find((m) => m.phase === 'summarize');
    if (summary === undefined) throw new Error('기획안 답변이 없다');
    meeting.result = summary.content;
    meeting.status = 'done';
    writeData(`${meeting.id}.md`, toMarkdown(meeting, summary.content));
    saveMeeting(meeting);
  } catch (error) {
    console.error(error);
    meeting.status = 'error';
    meeting.failedPhase = from;
    meeting.errors = [(error as Error).message];
    saveMeeting(meeting);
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
    status: 'ideate',
    agents: agents.map((a, index) => ({ id: `a${index + 1}`, ...a })),
    materials: materials.filter((m) => m.text.trim() !== ''),
    messages: [],
    ideas: [],
    errors: [],
  };
  void advance(meeting, 'ideate');
  return meeting;
}

export function pickIdeas(meeting: Meeting, input: unknown) {
  if (meeting.status !== 'pick') throw new InputError('지금은 아이디어를 고를 단계가 아니에요.');
  const pick = pickSchema.parse(input);
  if (pick.ideaIds.some((id) => !meeting.ideas.some((idea) => idea.id === id))) {
    throw new InputError('없는 아이디어예요.');
  }
  meeting.pick = pick;
  void advance(meeting, 'refine');
}

export function retryMeeting(meeting: Meeting) {
  if (meeting.status !== 'error' || meeting.failedPhase === undefined) {
    throw new InputError('다시 시도할 단계가 없어요.');
  }
  void advance(meeting, meeting.failedPhase);
}
