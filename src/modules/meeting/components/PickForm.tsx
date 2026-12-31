'use client';

import { useState } from 'react';

import { LIMITS, type MeetingView } from '@/api/schema';
import { Button } from '@/modules/_common/components/Button';
import { Field, TextArea } from '@/modules/_common/components/Field';
import { ErrorText } from '@/modules/_common/components/Text';

import { usePickIdeas } from '../hooks/use-meeting-actions';
import { IdeaOption } from './IdeaOption';

export function PickForm({ view }: { view: MeetingView }) {
  const [picked, setPicked] = useState<readonly string[]>([]);
  const [note, setNote] = useState('');
  const pick = usePickIdeas(view.id);
  const toggle = (id: string) =>
    setPicked((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        pick.mutate({ ideaIds: [...picked], note });
      }}
    >
      <h2 className="mb-4 text-[22px] leading-snug font-bold">
        발전시킬 아이디어를 1~{LIMITS.picks}개 고르세요
      </h2>
      <div className="mb-4 grid gap-3">
        {view.ideas.map((idea) => (
          <IdeaOption
            key={idea.id}
            view={view}
            idea={idea}
            checked={picked.includes(idea.id)}
            onToggle={() => toggle(idea.id)}
          />
        ))}
      </div>
      <Field label="방향이나 조건 (선택)">
        <TextArea
          value={note}
          maxLength={LIMITS.note}
          placeholder="예: 1인 개발로 한 달 안에 만들 수 있는 크기로 줄여 줘"
          onChange={(event) => setNote(event.target.value)}
        />
      </Field>
      <div className="mt-4 flex flex-wrap items-center justify-end gap-4">
        <ErrorText>{pick.error?.message}</ErrorText>
        <Button type="submit" variant="primary" disabled={pick.isPending}>
          이 아이디어로 계속
        </Button>
      </div>
    </form>
  );
}
