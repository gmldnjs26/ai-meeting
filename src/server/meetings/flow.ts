import { HOST_ID, type Member, type Turn } from '@/api/schema';

/** 참가자가 이만큼 말할 때마다 사회자가 쟁점을 정리한다 */
export const SAYS_PER_ISSUE = 7;
/** 이만큼 말하기 전에는 사회자가 토론을 끝내지 못한다 */
export const MIN_SAYS = 14;
/** 틀린 사실이 나와 다시 여는 토론에서 말하는 횟수 */
export const SAYS_AFTER_CHECK = SAYS_PER_ISSUE;
/** 사실 확인은 이만큼까지만 한다 */
const MAX_CHECKS = 2;
/** 두 사람만 이만큼 주고받았으면 다른 사람에게 넘긴다 */
const DUEL_LIMIT = 4;

export const says = (turns: readonly Turn[]) => turns.filter((t) => t.kind === 'say');

export type Step =
  /** `last`면 새 쟁점을 열지 않고 지금 쟁점의 결론만 낸다 */
  | { kind: 'host'; last: boolean }
  /** 손을 든 사람이 말한다. 새 쟁점에 아무도 손을 들지 않으면 건너뛰지 않고 `fallback`이 말한다 */
  | { kind: 'say'; fallback: string; canSkip: boolean }
  | { kind: 'close' };

/** 다음에 할 일. 저장된 발언만 보고 정하므로 멈췄다 이어도, 서버가 꺼졌다 켜져도 결과가 같다 */
export function nextStep(
  turns: readonly Turn[],
  agents: readonly Pick<Member, 'id'>[],
  { maxTurns, finishRequested }: { maxTurns: number; finishRequested: boolean },
): Step {
  const spoken = says(turns);
  if (finishRequested) return { kind: 'close' };
  const lastHost = turns.findLastIndex((t) => t.kind === 'host');
  if (lastHost === -1) return { kind: 'host', last: false };
  // 틀린 사실이 나왔으면 그것을 두고 새 쟁점을 연다
  const lastCheck = turns.findLastIndex((t) => t.kind === 'check');
  if (lastCheck > lastHost) return { kind: 'host', last: false };
  // 끝내기로 한 사회자는 새 쟁점을 열지 않는다
  if (turns[lastHost].issue === null) return { kind: 'close' };
  const limit =
    lastCheck === -1 ? maxTurns : says(turns.slice(0, lastCheck)).length + SAYS_AFTER_CHECK;
  if (spoken.length >= limit) return { kind: 'host', last: true };
  if (says(turns.slice(lastHost)).length >= SAYS_PER_ISSUE) return { kind: 'host', last: false };
  const canSkip = says(turns.slice(lastHost)).length > 0;
  return { kind: 'say', fallback: nextSpeaker(turns, agents), canSkip };
}

/**
 * 말하고 싶은 정도가 같을 때 먼저 말할 사람. 지목받은 사람이 바로 답한다. 아무도 지목하지 않았으면 반박당한 사람이 답한다.
 * 첫 바퀴에는 모두 한 번씩 말하고, 두 사람만 길게 주고받으면 가장 적게 말한 사람에게 넘긴다.
 */
export function nextSpeaker(turns: readonly Turn[], agents: readonly Pick<Member, 'id'>[]): string {
  const spoken = says(turns);
  const last = turns.findLast((t) => t.kind === 'say' || t.kind === 'host');
  const count = (id: string) => spoken.filter((t) => t.author === id).length;
  const candidates = agents.map((a) => a.id).filter((id) => id !== spoken.at(-1)?.author);
  const quietest = candidates.reduce((a, b) => (count(b) < count(a) ? b : a));

  if (last?.kind === 'host' && last.askTo !== null && candidates.includes(last.askTo)) {
    return last.askTo;
  }
  if (count(quietest) === 0) return quietest;
  const recent = spoken.slice(-DUEL_LIMIT);
  const duel = recent.length === DUEL_LIMIT && new Set(recent.map((t) => t.author)).size <= 2;
  if (duel) {
    const outsiders = candidates.filter((id) => !recent.some((t) => t.author === id));
    if (outsiders.length > 0) return outsiders.reduce((a, b) => (count(b) < count(a) ? b : a));
  }
  const repliedTo = turns.find((t) => t.id === last?.replyTo)?.author;
  return [last?.askTo, repliedTo].find((id) => id && candidates.includes(id)) ?? quietest;
}

/** 아직 아무도 읽지 못한 사용자의 말. 다음 사람이 먼저 답해야 한다 */
export function unansweredUserTurns(turns: readonly Turn[]): Turn[] {
  const seen = turns.reduce((max, t) => (t.kind === 'user' ? max : Math.max(max, t.seen)), 0);
  return turns.slice(seen).filter((t) => t.kind === 'user');
}

/** 토론이 끝난 뒤의 단계. 결론을 떠받치는 사실을 확인하고, 다시 토론했으면 새로 나온 주장도 확인한다 */
export function afterDebate(turns: readonly Turn[], finishRequested: boolean): 'check' | 'closing' {
  const checks = turns.filter((t) => t.kind === 'check').length;
  if (checks === 0) return 'check';
  const talkedSince = says(turns.slice(turns.findLastIndex((t) => t.kind === 'check'))).length > 0;
  return !finishRequested && talkedSince && checks < MAX_CHECKS ? 'check' : 'closing';
}

/** 사실 확인 뒤의 단계. 틀린 주장이 있으면 한 번만 토론을 다시 연다 */
export function afterCheck(turns: readonly Turn[], finishRequested: boolean): 'debate' | 'closing' {
  const checks = turns.filter((t) => t.kind === 'check');
  const wrong = checks.at(-1)?.facts.some((f) => f.verdict === 'wrong') ?? false;
  return wrong && !finishRequested && checks.length < MAX_CHECKS ? 'debate' : 'closing';
}

export const canFinish = (turns: readonly Turn[]) => says(turns).length >= MIN_SAYS;

export const openIssue = (turns: readonly Turn[]) =>
  turns.findLast((t) => t.kind === 'host' && t.author === HOST_ID)?.issue ?? null;
