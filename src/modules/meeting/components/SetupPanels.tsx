'use client';

import type { Agent, Provider } from '@/api/schema';
import { AgentPanel } from '@/modules/agent/components/AgentPanel';
import { useAgents } from '@/modules/agent/hooks/use-agents';

import { TopicForm } from './TopicForm';

interface Props {
  providers: Provider[];
  initialAgents: Agent[];
}

/** 준비 화면의 왼쪽 — 매번 새로 쓰는 주제 · 자료와 저장되는 참가자 설정. 회의를 시작할 때 둘을 함께 보낸다 */
export function SetupPanels({ providers, initialAgents }: Props) {
  const { agents, setAgents, saveMessage } = useAgents(initialAgents);
  return (
    <>
      <TopicForm agents={agents} />
      <AgentPanel
        providers={providers}
        agents={agents}
        onChange={setAgents}
        saveMessage={saveMessage}
      />
    </>
  );
}
