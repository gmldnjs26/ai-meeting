'use client';

import { useMutation } from '@tanstack/react-query';

import { postRoute } from '@/api/route-client';
import type { PickInput } from '@/api/schema';

/** 결과는 SSE로 온다 (`use-meeting-stream.ts`). 여기서는 요청만 보낸다 */
export const usePickIdeas = (id: string) =>
  useMutation({ mutationFn: (input: PickInput) => postRoute(`/api/meetings/${id}/pick`, input) });

export const useRetryMeeting = (id: string) =>
  useMutation({ mutationFn: () => postRoute(`/api/meetings/${id}/retry`) });
