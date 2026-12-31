import { cn } from '@/lib/cn';

/** 아주 넓은 화면에서만 글의 폭을 묶는다. 넓을 때는 글자도 키워 한 줄이 너무 길어지지 않게 한다 */
const READING = 'mx-auto max-w-[62rem] text-base leading-[1.7] lg:text-[17px]';

interface ScrollerProps extends React.ComponentProps<'div'> {
  label: string;
}

/** 키보드로도 스크롤할 수 있는 읽기 칸. `relative`가 없으면 안의 sr-only 글이 페이지를 늘린다 */
export function Scroller({ label, hidden, children, ...props }: ScrollerProps) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className={cn('relative min-h-0 flex-1 overflow-auto p-4 lg:p-6', hidden && 'hidden')}
      {...props}
    >
      <div className={READING}>{children}</div>
    </div>
  );
}
