'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';

import { queryKeys } from '@/api/query-keys';
import { postRoute } from '@/api/route-client';
import type { Agent } from '@/api/schema';

const SAVE_DELAY_MS = 400;

/**
 * 참가자 설정. 고치면 바로 화면에 반영하고 잠시 뒤 서버에 저장한다.
 * 값은 Query 캐시에 둔다 — 회의에 다녀와도 라우터가 들고 있던 옛 `initialAgents`로 돌아가지 않는다.
 */
export function useAgents(initialAgents: Agent[]) {
  const client = useQueryClient();
  const [saveMessage, setSaveMessage] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const { data: agents } = useQuery({
    queryKey: queryKeys.agents,
    queryFn: () => initialAgents,
    initialData: initialAgents,
    staleTime: Infinity,
    gcTime: Infinity,
  });

  function setAgents(next: Agent[]) {
    client.setQueryData(queryKeys.agents, next);
    setSaveMessage('저장 중…');
    clearTimeout(timer.current);
    // 화면을 떠나도 취소하지 않는다. 마지막 수정이 사라지면 안 된다
    timer.current = setTimeout(async () => {
      try {
        await postRoute('/api/agents', next);
        setSaveMessage('자동으로 저장했어요');
      } catch (error) {
        setSaveMessage(`저장하지 못했어요: ${(error as Error).message}`);
      }
    }, SAVE_DELAY_MS);
  }

  return { agents, setAgents, saveMessage };
}
