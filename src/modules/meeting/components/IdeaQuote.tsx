import type { MeetingView } from '@/api/schema';
import { cn } from '@/lib/cn';
import { toneOf } from '@/modules/_common/components/Avatar';

import { agentIndex, agentName } from '../utils/view';

/** 누구의 어떤 아이디어를 두고 말하는지. 모델이 없는 번호를 적었으면 그 번호를 그대로 보여 준다 */
export function IdeaQuote({ view, ideaId }: { view: MeetingView; ideaId: string }) {
  const idea = view.ideas.find((i) => i.id === ideaId);
  if (idea === undefined) return <p className="text-sm text-label-secondary">{ideaId}</p>;
  return (
    <p className={cn('border-l-3 pl-2.5 text-sm', toneOf(agentIndex(view, idea.author)).rail)}>
      {agentName(view, idea.author)}의 아이디어: <b>{idea.title}</b>
    </p>
  );
}
