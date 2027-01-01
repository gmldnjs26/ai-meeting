import { z } from 'zod';

import { type Candidate, LIMITS, type Meeting, type Score, SUMMARIZER_ID } from '@/api/schema';

import { config } from '../config';
import { mergePrompt, proposePrompt, scorePrompt, SUMMARIZER_SYSTEM, systemFor } from './prompts';
import { ask, setSpeaking } from './steps';

const text = z.string().trim().min(1);
const ideasSchema = z.object({
  ideas: z.array(z.object({ title: text, description: z.string() })).min(1),
});
const scoresSchema = z.object({
  scores: z.array(z.object({ id: z.string(), score: z.number(), reason: z.string() })),
});

/** 아직 답하지 않은 참가자에게만 동시에 묻는다. 다시 시도해도 받은 답은 남는다 */
async function askPending(
  meeting: Meeting,
  answered: (id: string) => boolean,
  run: (speaker: Meeting['agents'][number]) => Promise<void>,
) {
  const pending = meeting.agents.filter((a) => !answered(a.id));
  setSpeaking(
    meeting,
    pending.map((a) => a.id),
  );
  const results = await Promise.allSettled(
    pending.map(async (speaker) => {
      await run(speaker);
      setSpeaking(
        meeting,
        meeting.speaking.filter((id) => id !== speaker.id),
      );
    }),
  );
  const failed = results.find((r) => r.status === 'rejected');
  if (failed) throw failed.reason;
}

/** 먼저 나온 말에 끌려가지 않게 서로의 답을 보지 않고 후보를 낸 뒤 서기가 겹치는 것을 합친다 */
export async function proposeCandidates(meeting: Meeting) {
  if (meeting.candidates.length > 0) return;
  await askPending(
    meeting,
    (id) => meeting.proposals.some((p) => p.author === id),
    async (speaker) => {
      const prompt = proposePrompt(meeting, speaker);
      const { ideas } = await ask(meeting, speaker, systemFor(speaker), prompt, ideasSchema);
      meeting.proposals.push({ author: speaker.id, ideas });
    },
  );
  setSpeaking(meeting, [SUMMARIZER_ID]);
  const clerk = { id: SUMMARIZER_ID, name: '서기', ...config().summarizer };
  const { ideas } = await ask(meeting, clerk, SUMMARIZER_SYSTEM, mergePrompt(meeting), ideasSchema);
  meeting.candidates = ideas
    .slice(0, LIMITS.candidates)
    .map((idea, index) => ({ id: `c${index + 1}`, ...idea }));
}

/** 토론 전에 각자 모든 후보에 점수를 준다 */
export async function scoreCandidates(meeting: Meeting) {
  await askPending(
    meeting,
    (id) => meeting.scores.some((s) => s.author === id),
    async (speaker) => {
      const prompt = scorePrompt(meeting, speaker);
      const reply = await ask(meeting, speaker, systemFor(speaker), prompt, scoresSchema);
      meeting.scores.push(...validScores(reply.scores, meeting.candidates, speaker.id));
    },
  );
  setSpeaking(meeting, []);
}

/** 없는 후보의 점수와 두 번 매긴 점수를 버리고 1~5점으로 맞춘다 */
export function validScores(
  scores: readonly { id: string; score: number; reason: string }[],
  candidates: readonly Candidate[],
  author: string,
): Score[] {
  return candidates.flatMap(({ id }) => {
    const found = scores.find((s) => s.id.trim() === id);
    if (found === undefined) return [];
    const score = Math.min(5, Math.max(1, Math.round(found.score)));
    return [{ author, candidateId: id, score, reason: found.reason }];
  });
}
