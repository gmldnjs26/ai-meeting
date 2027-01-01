import { z } from 'zod';

import { CHECKER_ID, type Fact, LIMITS, type Meeting, SUMMARIZER_ID } from '@/api/schema';

import { config } from '../config';
import { CHECKER_SYSTEM, checkPrompt, claimsPrompt, SUMMARIZER_SYSTEM } from './prompts';
import { addTurn, ask, setSpeaking } from './steps';

const claimsSchema = z.object({ claims: z.array(z.string().trim().min(1)) });
const findingSchema = z.object({
  verdict: z.enum(['confirmed', 'wrong', 'unknown']),
  finding: z.string(),
  sources: z.array(z.object({ title: z.string(), url: z.string() })),
});
type Finding = z.infer<typeof findingSchema>;

/** 웹페이지에서 온 주소라 http(s)만 링크로 쓴다 */
function isWebUrl(url: string): boolean {
  const { protocol } = URL.parse(url) ?? {};
  return protocol === 'https:' || protocol === 'http:';
}

/** 출처가 없으면 확인한 것으로 치지 않는다 */
export function toFact(id: string, claim: string, { verdict, finding, sources }: Finding): Fact {
  const links = sources.filter((s) => isWebUrl(s.url));
  return {
    id,
    claim,
    verdict: links.length === 0 ? 'unknown' : verdict,
    finding,
    sources: links,
  };
}

function summaryOf(facts: readonly Fact[]): string {
  if (facts.length === 0) return '웹에서 확인할 만한 새 주장이 없었어요.';
  const count = (verdict: Fact['verdict']) => facts.filter((f) => f.verdict === verdict).length;
  return `결론을 떠받치는 주장 ${facts.length}개를 웹에서 확인했어요. 맞음 ${count('confirmed')}개, 틀림 ${count('wrong')}개, 확인 못 함 ${count('unknown')}개예요.`;
}

/**
 * 결론을 떠받치는 주장을 골라 웹에서 확인한다.
 * 확인하는 모델에는 **주장 한 문장만** 준다. 주제와 자료의 개인 정보가 검색어로 나가지 않는다.
 */
export async function checkFacts(meeting: Meeting) {
  setSpeaking(meeting, [CHECKER_ID]);
  const clerk = { id: SUMMARIZER_ID, name: '서기', ...config().summarizer };
  const prompt = claimsPrompt(meeting);
  const { claims } = await ask(meeting, clerk, SUMMARIZER_SYSTEM, prompt, claimsSchema);
  const known = meeting.turns.flatMap((t) => t.facts).length;
  const checker = {
    id: CHECKER_ID,
    name: '사실 확인',
    provider: 'claude',
    model: config().checkerModel,
  } as const;
  const facts = await Promise.all(
    claims.slice(0, LIMITS.claims).map(async (claim, index) => {
      const id = `f${known + index + 1}`;
      try {
        const reply = await ask(
          meeting,
          checker,
          CHECKER_SYSTEM,
          checkPrompt(claim),
          findingSchema,
          {
            search: true,
          },
        );
        return toFact(id, claim, reply);
      } catch {
        // 하나를 확인하지 못했다고 회의를 멈추지 않는다. 오류는 ask가 기록한다
        return toFact(id, claim, {
          verdict: 'unknown',
          finding: '검색이 실패해서 확인하지 못했어요.',
          sources: [],
        });
      }
    }),
  );
  // 사용자의 말에 답한 것이 아니므로 읽은 발언으로 세지 않는다
  addTurn(meeting, { kind: 'check', author: CHECKER_ID, text: summaryOf(facts), seen: 0, facts });
  setSpeaking(meeting, []);
}
