import { cn } from '@/lib/cn';
import { Button } from '@/modules/_common/components/Button';

export type Tab = 'plan' | 'talk' | 'ask' | 'info';

interface Props {
  tab: Tab;
  hasPlan: boolean;
  onSelect: (tab: Tab) => void;
}

/** 기획안, 대화, 상의를 오간다. 좁은 화면에서는 왼쪽 패널도 탭 하나가 된다 */
export function StageTabs({ tab, hasPlan, onSelect }: Props) {
  const tabs = [
    ...(hasPlan ? [{ id: 'plan', label: '기획안' } as const] : []),
    { id: 'talk', label: '대화' } as const,
    ...(hasPlan ? [{ id: 'ask', label: 'Opus와 상의' } as const] : []),
    { id: 'info', label: '진행 · 비용' } as const,
  ];
  return (
    <div className={cn('mb-3 flex flex-wrap gap-2 lg:col-start-2', !hasPlan && 'lg:hidden')}>
      {tabs.map(({ id, label }) => (
        <Button
          key={id}
          aria-pressed={id === tab}
          onClick={() => onSelect(id)}
          className={cn(
            'rounded-full',
            id === tab && 'border-accent bg-accent/18 font-bold',
            id === 'info' && 'lg:hidden',
          )}
        >
          {label}
        </Button>
      ))}
    </div>
  );
}
