import { cn } from '@/lib/cn';

import { panelClass } from './Panel';

/**
 * 준비 화면의 뼈대 — 왼쪽 설정, 오른쪽 안내. 넓으면 따로 스크롤하고 좁으면 위아래로 쌓는다.
 * `relative`가 없으면 안에 있는 sr-only 글이 페이지 전체를 늘린다.
 */
export function Panes({ side, children }: { side: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="relative grid min-h-0 flex-1 content-start gap-4 overflow-auto p-4 lg:grid-cols-[minmax(340px,5fr)_minmax(0,7fr)] lg:content-stretch lg:overflow-visible">
      <div className="relative grid min-w-0 content-start gap-4 lg:overflow-auto">{side}</div>
      <main className={cn(panelClass, 'relative min-h-50 min-w-0 lg:overflow-auto')}>
        {children}
      </main>
    </div>
  );
}
