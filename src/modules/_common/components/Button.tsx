import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

type Variant = 'default' | 'primary';

/** 링크를 버튼처럼 보이게 할 때도 쓴다. 높이는 입력 칸과 같은 40px이다 */
export function buttonClass(variant: Variant = 'default', className?: string) {
  return cn(
    'inline-flex min-h-10 items-center justify-center rounded-lg border px-3.5 transition-colors disabled:opacity-45',
    variant === 'default' &&
      'border-separator bg-fill enabled:hover:bg-fill-hover [a]:hover:bg-fill-hover',
    variant === 'primary' &&
      'border-transparent bg-accent px-5 font-bold text-on-accent enabled:hover:bg-accent-hover [a]:hover:bg-accent-hover',
    className,
  );
}

export function Button({
  variant,
  className,
  type = 'button',
  ...props
}: ComponentProps<'button'> & { variant?: Variant }) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}
