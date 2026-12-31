import { cn } from '@/lib/cn';

interface Props {
  tone: 'weakness' | 'improvement';
  label: string;
  children: string;
}

/** `약점 …` · `개선안 …` — 색이 있는 이름표 뒤에 본문을 잇는다 */
export function Labeled({ tone, label, children }: Props) {
  return (
    <p className="whitespace-pre-wrap">
      <span
        className={cn('font-semibold', tone === 'weakness' ? 'text-negative' : 'text-positive')}
      >
        {label}
      </span>{' '}
      {children}
    </p>
  );
}
