import { z, ZodError } from 'zod';

import type { Meeting, Member, Turn } from '@/api/schema';

import { callerOf } from '../providers';
import { plainText } from './plain-text';
import { saveMeeting } from './store';

export type Speaker = Pick<Member, 'id' | 'name' | 'provider' | 'model'>;

const ATTEMPTS = 2;

/** 모델에게 묻고 답을 파싱한다. 발언이 수십 번이라 한 번의 실패로 멈추지 않게 다시 한 번 묻는다 */
export async function ask<T>(
  meeting: Pick<Meeting, 'usage'>,
  speaker: Speaker,
  system: string,
  prompt: string,
  reply: z.ZodType<T>,
  { search = false }: { search?: boolean } = {},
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
        search,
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

export function addTurn(meeting: Meeting, turn: NewTurn) {
  meeting.turns.push({
    replyTo: null,
    askTo: null,
    issue: null,
    settled: null,
    alsoRaised: [],
    stance: null,
    changed: null,
    changedBy: null,
    facts: [],
    ...turn,
    text: plainText(turn.text),
    id: `t${meeting.turns.length + 1}`,
    at: new Date().toISOString(),
  });
}

export function setSpeaking(meeting: Meeting, ids: string[]) {
  meeting.speaking = ids;
  saveMeeting(meeting);
}
