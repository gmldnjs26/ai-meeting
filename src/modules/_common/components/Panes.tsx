import type { Ref } from 'react';

import { cn } from '@/lib/cn';

import { panelClass } from './Panel';

interface Props {
  side: React.ReactNode;
  children: React.ReactNode;
  mainRef?: Ref<HTMLElement>;
  onMainScroll?: () => void;
}

/** 화면의 뼈대 — 왼쪽 설정 · 진행, 오른쪽 대화 · 결과. 넓으면 따로 스크롤하고 좁으면 위아래로 쌓는다 */
export function Panes({ side, children, mainRef, onMainScroll }: Props) {
  return (
    <div className="grid min-h-0 flex-1 content-start gap-4 p-4 lg:grid-cols-[minmax(340px,5fr)_minmax(0,7fr)] lg:content-stretch">
      <div className="grid min-w-0 content-start gap-4 lg:overflow-auto">{side}</div>
      <main
        ref={mainRef}
        onScroll={onMainScroll}
        className={cn(panelClass, 'min-h-50 min-w-0 lg:overflow-auto')}
      >
        {children}
      </main>
    </div>
  );
}
