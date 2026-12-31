import type { MeetingView } from '@/api/schema';

function messageOf({ status, finishRequested, speaking, raising }: MeetingView): string | null {
  if (status === 'debate' && finishRequested) {
    return '지금 발언이 끝나면 마지막 입장으로 넘어가요.';
  }
  if (status !== 'paused') return null;
  return speaking.length > 0 || raising !== null
    ? '지금 발언까지 듣고 멈춰요.'
    : '멈췄어요. 이어서 토론을 누르면 계속해요.';
}

/** 누른 버튼이 어떻게 처리되는지와 연결 상태를 입력 칸 위에서 알려 준다 */
export function StatusLine({ view, disconnected }: { view: MeetingView; disconnected: boolean }) {
  const message = disconnected ? '서버와 연결이 끊겼어요. 다시 연결하고 있어요…' : messageOf(view);
  return (
    <div role="status" className={disconnected ? 'text-negative' : 'text-label-secondary'}>
      {message !== null && <p className="px-3 pt-3 text-sm">{message}</p>}
    </div>
  );
}
