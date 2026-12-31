import type { MeetingView } from '@/api/schema';
import { cn } from '@/lib/cn';
import { Avatar, toneOf } from '@/modules/_common/components/Avatar';

import { agentIndex, agentName } from '../utils/view';

interface Props {
  view: MeetingView;
  author: string;
  /** 이름 옆에 붙는 설명 */
  note?: React.ReactNode;
  children: React.ReactNode;
}

/** 아바타 + 이름 + 말한 내용 */
export function Speech({ view, author, note, children }: Props) {
  const index = agentIndex(view, author);
  const name = agentName(view, author);
  return (
    <article className="flex gap-3">
      <Avatar name={name} index={index} />
      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex flex-wrap items-baseline gap-x-2 leading-snug">
          <h3 className={cn('font-bold', toneOf(index).text)}>{name}</h3>
          {note}
        </div>
        {children}
      </div>
    </article>
  );
}
