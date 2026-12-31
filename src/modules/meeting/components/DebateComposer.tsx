'use client';

import { type KeyboardEvent, useState } from 'react';

import { LIMITS, type MeetingView } from '@/api/schema';
import { Button } from '@/modules/_common/components/Button';
import { TextArea } from '@/modules/_common/components/Field';
import { ErrorText } from '@/modules/_common/components/Text';

import { useControlMeeting, useSay } from '../hooks/use-meeting-actions';

/** 토론에 끼어드는 입력 칸. 쓰지 않아도 회의는 끝까지 간다 */
export function DebateComposer({ view }: { view: MeetingView }) {
  const [text, setText] = useState('');
  const say = useSay(view.id);
  const control = useControlMeeting(view.id);
  const paused = view.status === 'paused';

  function send() {
    if (text.trim() === '' || say.isPending) return;
    say.mutate(text, { onSuccess: () => setText('') });
  }

  function onKeyDown(event: KeyboardEvent) {
    // 한글을 조합하는 중의 Enter는 글자를 확정하는 것이다
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    send();
  }

  return (
    <form
      className="sticky -bottom-4 -mx-4 mt-5 -mb-4 grid gap-2 rounded-b-xl border-t border-separator bg-surface-popover p-3 lg:-bottom-5 lg:-mx-5 lg:-mb-5"
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <ErrorText>{(say.error ?? control.error)?.message}</ErrorText>
      <TextArea
        rows={1}
        aria-label="토론에 끼어들기"
        className="min-h-10"
        value={text}
        maxLength={LIMITS.say}
        placeholder="끼어들어 말하기 (선택). 다음 사람이 답해요"
        onKeyDown={onKeyDown}
        onChange={(event) => setText(event.target.value)}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button
          disabled={control.isPending}
          onClick={() => control.mutate(paused ? 'resume' : 'pause')}
        >
          {paused ? '이어서 토론' : '잠시 멈춤'}
        </Button>
        <Button disabled={control.isPending} onClick={() => control.mutate('finish')}>
          지금 결론 내기
        </Button>
        <Button
          type="submit"
          variant="primary"
          className="ml-auto"
          disabled={say.isPending || text.trim() === ''}
        >
          보내기
        </Button>
      </div>
    </form>
  );
}
