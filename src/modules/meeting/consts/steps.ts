import type { Status } from '@/api/schema';

/** 회의 순서. `error` · `paused` · `done`은 단계가 아니다 */
export const STEPS = [
  { id: 'candidates', label: '후보 채점' },
  { id: 'debate', label: '토론' },
  { id: 'check', label: '사실 확인' },
  { id: 'closing', label: '마지막 입장' },
  { id: 'summarize', label: '기획안 정리' },
] as const;

export const STATUS_LABEL: Record<Status, string> = {
  candidates: '후보를 채점하는 중',
  debate: '토론하는 중',
  paused: '잠시 멈춤',
  check: '사실을 확인하는 중',
  closing: '마지막 입장을 말하는 중',
  summarize: '기획안 정리 중',
  done: '완료',
  error: '중단됨',
};

/** 토론 방식 이전의 회의에만 있는 단계 */
export const LEGACY_PHASES = [
  { id: 'ideate', label: '각자 발상' },
  { id: 'critique', label: '상호 비판' },
  { id: 'refine', label: '발전' },
] as const;
