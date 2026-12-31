'use client';

import { useEffect } from 'react';

import type { MeetingView } from '@/api/schema';

import { meetingTitle } from '../utils/view';

/** 화면을 열어 둔 동안 상태가 바뀌면 탭 제목도 바꾼다. 처음 제목은 `page.tsx`의 메타데이터가 정한다 */
export function useMeetingTitle(view: MeetingView) {
  const title = meetingTitle(view);
  useEffect(() => {
    document.title = title;
  }, [title]);
}
