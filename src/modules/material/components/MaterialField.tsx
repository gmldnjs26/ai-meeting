'use client';

import { useRef } from 'react';

import { LIMITS } from '@/api/schema';
import { cn } from '@/lib/cn';
import { Button } from '@/modules/_common/components/Button';
import { Field, TextArea } from '@/modules/_common/components/Field';
import { Hint } from '@/modules/_common/components/Text';
import { useDraft } from '@/store/draft';

import { collectMaterials, countChars } from '../utils/collect';
import { FileList } from './FileList';

const ACCEPT =
  '.pdf,.docx,.doc,.rtf,.odt,.html,.htm,.txt,.md,.markdown,.csv,.tsv,.json,.yaml,.yml,.log,.xml';

interface Props {
  reading: boolean;
  onFiles: (files: File[]) => void;
}

export function MaterialField({ reading, onFiles }: Props) {
  const { note, files, update, removeFile } = useDraft();
  const pickerRef = useRef<HTMLInputElement>(null);
  const chars = countChars(collectMaterials(note, files));

  return (
    <div>
      <Field label="자료">
        <TextArea
          value={note}
          placeholder="회의에 참고할 글을 붙여 넣으세요 (선택)"
          onChange={(event) => update({ note: event.target.value })}
        />
      </Field>
      <FileList files={files} onRemove={removeFile} />
      <input
        ref={pickerRef}
        type="file"
        multiple
        hidden
        accept={ACCEPT}
        onChange={(event) => {
          onFiles([...(event.target.files ?? [])]);
          event.target.value = '';
        }}
      />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button disabled={reading} onClick={() => pickerRef.current?.click()}>
          파일 추가
        </Button>
        <span
          role="status"
          className={cn(
            'text-[13px]',
            chars > LIMITS.materials ? 'text-negative' : 'text-label-secondary',
          )}
        >
          {reading
            ? '파일을 읽는 중…'
            : `자료 ${chars.toLocaleString('ko')} / ${LIMITS.materials.toLocaleString('ko')}자`}
        </span>
      </div>
      <Hint className="mt-2">
        PDF, Word, 텍스트, CSV를 끌어다 놓아도 돼요. 자료는 모든 참가자의 AI 회사로 전송돼요.
      </Hint>
    </div>
  );
}
