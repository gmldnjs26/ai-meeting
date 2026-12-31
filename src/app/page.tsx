import { Panes } from '@/modules/_common/components/Panes';
import { defaultAgents } from '@/modules/agent/utils/list';
import { EmptyConversation } from '@/modules/meeting/components/EmptyConversation';
import { SetupPanels } from '@/modules/meeting/components/SetupPanels';
import { loadAgents } from '@/server/agents';
import { listProviders } from '@/server/providers';

// 저장한 참가자와 config.json을 요청할 때마다 읽는다
export const dynamic = 'force-dynamic';

export default function SetupPage() {
  const providers = listProviders();
  return (
    <Panes
      side={
        <SetupPanels
          providers={providers}
          initialAgents={loadAgents() ?? defaultAgents(providers)}
        />
      }
    >
      <EmptyConversation />
    </Panes>
  );
}
