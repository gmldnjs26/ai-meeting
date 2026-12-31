import type { MeetingView } from '@/api/schema';
import { cn } from '@/lib/cn';
import { Avatar, toneOf } from '@/modules/_common/components/Avatar';

import { agentIndex, agentName } from '../utils/view';

interface Props {
  view: MeetingView;
  author: string;
  children: React.ReactNode;
}

/** 아바타 + 이름 + 말한 내용 */
export function Speech({ view, author, children }: Props) {
  const index = agentIndex(view, author);
  const name = agentName(view, author);
  return (
    <article className="flex gap-3">
      <Avatar name={name} index={index} />
      <div className="min-w-0 flex-1">
        <h3 className={cn('mb-1.5 leading-snug font-bold', toneOf(index).text)}>{name}</h3>
        {children}
      </div>
    </article>
  );
}
