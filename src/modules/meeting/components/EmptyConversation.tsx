import { Notice } from '@/modules/_common/components/Notice';

export function EmptyConversation() {
  return (
    <Notice
      title="회의를 시작하면 대화가 여기에 나타나요."
      detail="후보 채점 → 토론 → 사실 확인 → 기획안까지 알아서 진행해요"
    />
  );
}
