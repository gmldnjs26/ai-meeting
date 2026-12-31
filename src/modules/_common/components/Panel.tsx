import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

/** 테두리 있는 유리 패널. 안쪽 여백은 여기서만 정한다 */
export const panelClass = 'rounded-xl border border-separator bg-surface p-4 lg:p-5';

export function Panel({ className, ...props }: ComponentProps<'section'>) {
  return <section className={cn(panelClass, className)} {...props} />;
}

export function PanelTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-3 text-base leading-normal font-bold">{children}</h2>;
}

/** 패널 안의 카드 */
export function Card({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn('rounded-[10px] border border-separator bg-well p-4', className)}
      {...props}
    />
  );
}
