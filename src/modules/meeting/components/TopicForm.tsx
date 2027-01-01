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

import { useAskQuestions } from '../hooks/use-ask-questions';
import { useCreateMeeting } from '../hooks/use-create-meeting';
import { QuestionFields } from './QuestionFields';

export function TopicForm({ agents }: { agents: Agent[] }) {
  const { topic, note, files, update } = useDraft();
  const [dragging, setDragging] = useState(false);
  const readFiles = useReadFiles();
  const createMeeting = useCreateMeeting();
  const askQuestions = useAskQuestions();
  const [answers, setAnswers] = useState<readonly string[]>([]);
  const materials = collectMaterials(note, files);
  const asked = askQuestions.variables;
  // 묻고 나서 주제나 자료를 고쳤으면 그 질문은 버린다
  const questions =
    askQuestions.data !== undefined &&
    asked?.topic === topic &&
    JSON.stringify(asked.materials) === JSON.stringify(materials)
      ? askQuestions.data
      : [];
  const busy =
    readFiles.isPending ||
    askQuestions.isPending ||
    createMeeting.isPending ||
    createMeeting.isSuccess;

  function start() {
    createMeeting.mutate({
      topic,
      agents,
      materials,
      answers: questions.map(({ question }, index) => ({
        question,
        answer: answers[index] ?? '',
      })),
    });
  }

  function submit() {
    if (questions.length > 0) {
      start();
      return;
    }
    setAnswers([]);
    askQuestions.mutate(
      { topic, materials },
      { onSuccess: (list) => list.length === 0 && start() },
    );
  }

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
        submit();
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
      <ErrorText>{askQuestions.error?.message}</ErrorText>
      {questions.length > 0 && (
        <QuestionFields
          questions={questions}
          answers={answers}
          onChange={(index, answer) =>
            setAnswers(questions.map((_, i) => (i === index ? answer : (answers[i] ?? ''))))
          }
        />
      )}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {askQuestions.isPending && (
          <p role="status" className="text-[13px] text-label-secondary motion-safe:animate-pulse">
            먼저 물어볼 것이 있는지 보고 있어요…
          </p>
        )}
        {questions.length === 0 && (
          <Button disabled={busy || topic.trim() === ''} onClick={start}>
            질문 없이 시작
          </Button>
        )}
        <Button type="submit" variant="primary" disabled={busy}>
          회의 시작
        </Button>
      </div>
    </form>
  );
}
