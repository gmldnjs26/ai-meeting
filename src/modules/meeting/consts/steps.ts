import type { Status } from '@/api/schema';

/** 회의 순서. `error` · `done`은 단계가 아니다 */
export const STEPS = [
  { id: 'ideate', label: '각자 발상' },
  { id: 'critique', label: '상호 비판' },
  { id: 'pick', label: '아이디어 선택' },
  { id: 'refine', label: '발전' },
  { id: 'summarize', label: '기획안 정리' },
] as const;

/** 대화로 보여 주는 단계 */
export const TALK_PHASES = ['ideate', 'critique', 'refine'] as const;
export type TalkPhase = (typeof TALK_PHASES)[number];

export const STATUS_LABEL: Record<Status, string> = {
  ideate: '아이디어를 내는 중',
  critique: '서로 비판하는 중',
  pick: '아이디어를 고를 차례',
  refine: '발전시키는 중',
  summarize: '기획안 정리 중',
  done: '완료',
  error: '중단됨',
};
