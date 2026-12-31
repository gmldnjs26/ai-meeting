'use client';

import { useState } from 'react';

import type { MeetingView } from '@/api/schema';
import { Button } from '@/modules/_common/components/Button';

import { useControlMeeting, useSay } from '../hooks/use-meeting-actions';
import { Composer } from './Composer';

/** 토론에 끼어드는 입력 칸. 쓰지 않아도 회의는 끝까지 간다 */
export function DebateComposer({ view }: { view: MeetingView }) {
  const [confirming, setConfirming] = useState(false);
  const say = useSay(view.id);
  const control = useControlMeeting(view.id);
  const paused = view.status === 'paused';

  return (
    <Composer
      label="토론에 끼어들기"
      placeholder={
        paused
          ? '끼어들어 말하기 (선택). 이어서 토론하면 다음 사람이 답해요'
          : '끼어들어 말하기 (선택). 다음 사람이 답해요'
      }
      error={(say.error ?? control.error)?.message}
      busy={say.isPending}
      onSend={(text, clear) => say.mutate(text, { onSuccess: clear })}
    >
      {confirming ? (
        <>
          <p className="self-center text-sm">토론을 끝낼까요? 되돌릴 수 없어요.</p>
          <Button disabled={control.isPending} onClick={() => control.mutate('finish')}>
            끝내기
          </Button>
          <Button onClick={() => setConfirming(false)}>취소</Button>
        </>
      ) : (
        <>
          <Button
            disabled={control.isPending}
            onClick={() => control.mutate(paused ? 'resume' : 'pause')}
          >
            {paused ? '이어서 토론' : '잠시 멈춤'}
          </Button>
          <Button onClick={() => setConfirming(true)}>지금 결론 내기</Button>
        </>
      )}
    </Composer>
  );
}
