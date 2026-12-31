'use client';

import { useMutation } from '@tanstack/react-query';

import { postRoute } from '@/api/route-client';
import type { ControlAction } from '@/api/schema';

/** 결과는 SSE로 온다 (`use-meeting-stream.ts`). 여기서는 요청만 보낸다 */
export const useSay = (id: string) =>
  useMutation({ mutationFn: (text: string) => postRoute(`/api/meetings/${id}/say`, { text }) });

export const useControlMeeting = (id: string) =>
  useMutation({
    mutationFn: (action: ControlAction) => postRoute(`/api/meetings/${id}/control`, { action }),
  });

export const useRetryMeeting = (id: string) =>
  useMutation({ mutationFn: () => postRoute(`/api/meetings/${id}/retry`) });
