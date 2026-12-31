import { Notice } from '@/modules/_common/components/Notice';

export function EmptyConversation() {
  return (
    <Notice
      title="회의를 시작하면 대화가 여기에 나타나요."
      detail="발상 → 비판 → 내가 선택 → 발전 → 기획안"
    />
  );
}
