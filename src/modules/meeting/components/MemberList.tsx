import type { Member } from '@/api/schema';
import { Avatar } from '@/modules/_common/components/Avatar';
import { Panel, PanelTitle } from '@/modules/_common/components/Panel';

export function MemberList({ agents }: { agents: readonly Member[] }) {
  return (
    <Panel>
      <PanelTitle>참가자</PanelTitle>
      <ul className="grid gap-4">
        {agents.map((agent, index) => (
          <li key={agent.id} className="flex gap-3">
            <Avatar name={agent.name} index={index} />
            <div className="min-w-0">
              <p className="leading-snug font-bold">
                {agent.name}{' '}
                <span className="text-[13px] font-normal text-label-secondary">
                  {agent.model.replace('meta/', '')}
                </span>
              </p>
              <p
                title={agent.prompt}
                className="mt-0.5 line-clamp-3 text-[13px] text-label-secondary"
              >
                {agent.prompt}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
