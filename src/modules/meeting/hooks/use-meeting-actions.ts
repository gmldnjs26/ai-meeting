'use client';

import { useMutation } from '@tanstack/react-query';

import { postRoute } from '@/api/route-client';
import { type ControlAction, type MeetingView, meetingViewSchema } from '@/api/schema';

/** 결과는 SSE로 온다 (`use-meeting-stream.ts`). 여기서는 요청만 보낸다 */
export const useSay = (id: string) =>
  useMutation({ mutationFn: (text: string) => postRoute(`/api/meetings/${id}/say`, { text }) });

export const useControlMeeting = (id: string) =>
  useMutation({
    mutationFn: (action: ControlAction) => postRoute(`/api/meetings/${id}/control`, { action }),
  });

export const useRetryMeeting = (id: string) =>
  useMutation({ mutationFn: () => postRoute(`/api/meetings/${id}/retry`) });

/**
 * 끝난 회의를 두고 묻는다. 끝난 회의는 SSE가 닫혀 있으므로 바뀐 상태를 받아 `onView`로 넘긴다.
 * 답은 다시 이어진 SSE로 온다. 글이 없으면 마지막 질문을 다시 묻는다.
 */
export const useAskAdvisor = (id: string, onView: (view: MeetingView) => void) =>
  useMutation({
    mutationFn: async (text: string | null) =>
      meetingViewSchema.parse(
        await (text === null
          ? postRoute(`/api/meetings/${id}/chat/retry`)
          : postRoute(`/api/meetings/${id}/chat`, { text })),
      ),
    onSuccess: onView,
  });
