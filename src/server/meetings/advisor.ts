import { randomUUID } from 'node:crypto';

import { z } from 'zod';

import { ADVISOR_ID, type Meeting, saySchema, USER_ID } from '@/api/schema';

import { InputError } from '../errors';
import { ask } from './engine';
import { ADVISOR_SYSTEM, advisorPrompt } from './prompts';
import { saveMeeting } from './store';

const ADVISOR = { id: ADVISOR_ID, name: 'Opus', provider: 'claude', model: 'opus' } as const;
const replySchema = z.object({ text: z.string().trim().min(1) });

function addMessage(meeting: Meeting, author: typeof USER_ID | typeof ADVISOR_ID, text: string) {
  meeting.chat.push({ id: randomUUID(), author, text, at: new Date().toISOString() });
}

async function answer(meeting: Meeting) {
  try {
    const { text } = await ask(
      meeting,
      ADVISOR,
      ADVISOR_SYSTEM,
      advisorPrompt(meeting),
      replySchema,
    );
    addMessage(meeting, ADVISOR_ID, text);
  } catch (error) {
    meeting.chatError = (error as Error).message;
  } finally {
    meeting.chatting = false;
    saveMeeting(meeting);
  }
}

function start(meeting: Meeting) {
  meeting.chatting = true;
  meeting.chatError = null;
  saveMeeting(meeting);
  void answer(meeting);
}

/** 질문을 넣고 바로 돌려준다. 답은 뒤에서 쓰고 화면은 SSE로 본다 */
export function askAdvisor(meeting: Meeting, input: unknown) {
  const { text } = saySchema.parse(input);
  if (meeting.result === undefined) throw new InputError('기획안이 나온 뒤에 상의할 수 있어요.');
  if (meeting.chatting) throw new InputError('답을 쓰고 있어요. 끝나면 이어서 물어보세요.');
  addMessage(meeting, USER_ID, text);
  start(meeting);
}

/** 답하지 못한 마지막 질문을 다시 묻는다 */
export function retryAdvisor(meeting: Meeting) {
  if (meeting.chatting || meeting.chat.at(-1)?.author !== USER_ID) {
    throw new InputError('다시 물을 질문이 없어요.');
  }
  start(meeting);
}
