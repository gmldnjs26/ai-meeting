import { type Agent, LIMITS } from '@/api/schema';
import { cn } from '@/lib/cn';
import { Avatar } from '@/modules/_common/components/Avatar';
import { Button } from '@/modules/_common/components/Button';

interface Props {
  agents: readonly Agent[];
  selected: number;
  onSelect: (index: number) => void;
  onAdd: () => void;
}

export function AgentTabs({ agents, selected, onSelect, onAdd }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {agents.map((agent, index) => (
        <Button
          key={index}
          aria-pressed={index === selected}
          onClick={() => onSelect(index)}
          className={cn(
            'max-w-full gap-2 rounded-full pr-3.5 pl-[5px]',
            index === selected && 'border-accent bg-accent/18',
          )}
        >
          <Avatar name={agent.name} index={index} small />
          {agent.name || '이름 없음'}
        </Button>
      ))}
      <Button disabled={agents.length >= LIMITS.maxAgents} onClick={onAdd}>
        + 참가자 추가
      </Button>
    </div>
  );
}
