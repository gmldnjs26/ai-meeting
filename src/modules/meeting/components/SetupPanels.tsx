'use client';

import type { Agent, Provider } from '@/api/schema';
import { AgentPanel } from '@/modules/agent/components/AgentPanel';
import { useAgents } from '@/modules/agent/hooks/use-agents';

import { TopicForm } from './TopicForm';

interface Props {
  providers: Provider[];
  initialAgents: Agent[];
}

/** 준비 화면의 왼쪽 — 참가자 설정과 주제 · 자료. 회의를 시작할 때 둘을 함께 보낸다 */
export function SetupPanels({ providers, initialAgents }: Props) {
  const { agents, setAgents, saveMessage } = useAgents(initialAgents);
  return (
    <>
      <AgentPanel
        providers={providers}
        agents={agents}
        onChange={setAgents}
        saveMessage={saveMessage}
      />
      <TopicForm agents={agents} />
    </>
  );
}
