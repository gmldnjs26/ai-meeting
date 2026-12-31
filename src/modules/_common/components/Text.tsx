import { cn } from '@/lib/cn';

export function Hint({ className, children }: { className?: string; children: React.ReactNode }) {
  return <p className={cn('text-[13px] text-label-secondary', className)}>{children}</p>;
}

/** 오류 문구. 없으면 자리도 없다. 화면 낭독기가 바로 읽는다 */
export function ErrorText({ children }: { children: string | null | undefined }) {
  if (!children) return null;
  return (
    <p role="alert" className="whitespace-pre-wrap text-negative">
      {children}
    </p>
  );
}
