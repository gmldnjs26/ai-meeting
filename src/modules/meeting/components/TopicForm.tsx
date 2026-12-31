'use client';

import { type DragEvent, useState } from 'react';

import { type Agent, LIMITS } from '@/api/schema';
import { cn } from '@/lib/cn';
import { Button } from '@/modules/_common/components/Button';
import { Field, TextArea } from '@/modules/_common/components/Field';
import { panelClass, PanelTitle } from '@/modules/_common/components/Panel';
import { ErrorText } from '@/modules/_common/components/Text';
import { MaterialField } from '@/modules/material/components/MaterialField';
import { useReadFiles } from '@/modules/material/hooks/use-read-files';
import { collectMaterials } from '@/modules/material/utils/collect';
import { useDraft } from '@/store/draft';

import { useCreateMeeting } from '../hooks/use-create-meeting';

export function TopicForm({ agents }: { agents: Agent[] }) {
  const { topic, note, files, update } = useDraft();
  const [dragging, setDragging] = useState(false);
  const readFiles = useReadFiles();
  const createMeeting = useCreateMeeting();

  function drop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    if (!readFiles.isPending) readFiles.mutate([...event.dataTransfer.files]);
  }

  return (
    <form
      className={cn(
        panelClass,
        'grid gap-4',
        dragging && 'outline-2 -outline-offset-4 outline-accent outline-dashed',
      )}
      onSubmit={(event) => {
        event.preventDefault();
        createMeeting.mutate({ topic, agents, materials: collectMaterials(note, files) });
      }}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={drop}
    >
      <div>
        <PanelTitle>공통 주제와 자료</PanelTitle>
        <Field label="주제">
          <TextArea
            required
            value={topic}
            maxLength={LIMITS.topic}
            placeholder="예: 혼자 사는 직장인이 냉장고 재료를 버리지 않게 돕는 서비스"
            onChange={(event) => update({ topic: event.target.value })}
          />
        </Field>
      </div>
      <MaterialField reading={readFiles.isPending} onFiles={(list) => readFiles.mutate(list)} />
      <ErrorText>{readFiles.error?.message}</ErrorText>
      <ErrorText>{createMeeting.error?.message}</ErrorText>
      <Button
        type="submit"
        variant="primary"
        className="justify-self-end"
        disabled={readFiles.isPending || createMeeting.isPending || createMeeting.isSuccess}
      >
        회의 시작
      </Button>
    </form>
  );
}
