'use client';

import { type KeyboardEvent, useState } from 'react';

import { LIMITS } from '@/api/schema';
import { Button } from '@/modules/_common/components/Button';
import { TextArea } from '@/modules/_common/components/Field';
import { ErrorText } from '@/modules/_common/components/Text';

interface Props {
  label: string;
  placeholder: string;
  error?: string;
  /** 보낼 수 없는 동안. 글은 미리 써 둘 수 있다 */
  busy: boolean;
  /** 보내는 데 성공하면 `clear`로 입력 칸을 비운다 */
  onSend: (text: string, clear: () => void) => void;
  /** 입력 칸과 보내기 사이의 버튼 */
  children?: React.ReactNode;
}

/** 대화 입력 칸. Enter로 보내고 Shift+Enter로 줄을 바꾼다 */
export function Composer({ label, placeholder, error, busy, onSend, children }: Props) {
  const [text, setText] = useState('');

  function send() {
    if (text.trim() === '' || busy) return;
    onSend(text, () => setText(''));
  }

  function onKeyDown(event: KeyboardEvent) {
    // 한글을 조합하는 중의 Enter는 글자를 확정하는 것이다
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    send();
  }

  return (
    <form
      className="grid gap-2 p-3"
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <ErrorText>{error}</ErrorText>
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-0 basis-full lg:flex-1 lg:basis-0">
          <TextArea
            rows={1}
            aria-label={label}
            className="block min-h-10"
            value={text}
            maxLength={LIMITS.say}
            placeholder={placeholder}
            onKeyDown={onKeyDown}
            onChange={(event) => setText(event.target.value)}
          />
        </div>
        {children}
        <Button
          type="submit"
          variant="primary"
          className="ml-auto lg:ml-0"
          disabled={busy || text.trim() === ''}
        >
          보내기
        </Button>
      </div>
    </form>
  );
}
