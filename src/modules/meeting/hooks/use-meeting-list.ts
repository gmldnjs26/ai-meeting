'use client';

import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/api/query-keys';
import { getRoute } from '@/api/route-client';
import { meetingListSchema } from '@/api/schema';

/** 지난 회의 목록. 메뉴를 열 때마다 새로 받는다 */
export function useMeetingList(open: boolean) {
  return useQuery({
    queryKey: queryKeys.meetings,
    queryFn: async () => meetingListSchema.parse(await getRoute('/api/meetings')),
    enabled: open,
  });
}
