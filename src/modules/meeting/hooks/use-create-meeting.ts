'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { postRoute } from '@/api/route-client';
import { type CreateMeeting, meetingViewSchema } from '@/api/schema';
import { useDraft } from '@/store/draft';

/** 회의를 시작하고 그 화면으로 간다. 작성 중이던 주제와 자료는 비운다 */
export function useCreateMeeting() {
  const router = useRouter();
  const clearDraft = useDraft((state) => state.clear);
  return useMutation({
    mutationFn: async (input: CreateMeeting) =>
      meetingViewSchema.parse(await postRoute('/api/meetings', input)),
    onSuccess: ({ id }) => {
      clearDraft();
      router.push(`/meetings/${id}`);
    },
  });
}
