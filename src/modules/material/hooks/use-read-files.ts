'use client';

import { useMutation } from '@tanstack/react-query';

import { postFile } from '@/api/route-client';
import { materialSchema } from '@/api/schema';
import { useDraft } from '@/store/draft';

/** 파일을 서버에서 글자로 바꿔 작성 중인 자료에 더한다. 일부가 실패해도 나머지는 넣는다 */
export function useReadFiles() {
  const addFile = useDraft((state) => state.addFile);
  return useMutation({
    mutationFn: async (files: File[]) => {
      const failures: string[] = [];
      for (const file of files) {
        try {
          const path = `/api/materials?name=${encodeURIComponent(file.name)}` as const;
          addFile(materialSchema.parse(await postFile(path, file)));
        } catch (error) {
          failures.push((error as Error).message);
        }
      }
      if (failures.length > 0) throw new Error(failures.join('\n'));
    },
  });
}
