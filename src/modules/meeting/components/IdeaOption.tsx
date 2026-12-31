import type { Idea, MeetingView } from '@/api/schema';
import { Hint } from '@/modules/_common/components/Text';

import { agentName, critiquesOf } from '../utils/view';
import { Labeled } from './Labeled';

interface Props {
  view: MeetingView;
  idea: Idea;
  checked: boolean;
  onToggle: () => void;
}

export function IdeaOption({ view, idea, checked, onToggle }: Props) {
  return (
    <label className="grid cursor-pointer grid-cols-[18px_minmax(0,1fr)] gap-3 rounded-[10px] border border-separator bg-well p-4 has-checked:border-accent has-checked:bg-accent/12">
      <input
        type="checkbox"
        checked={checked}
        onChange={onToggle}
        className="my-[3px] size-[18px] accent-accent"
      />
      <span className="grid gap-2">
        <span>
          <b className="block">{idea.title}</b>
          <Hint>{agentName(view, idea.author)}</Hint>
        </span>
        <span className="whitespace-pre-wrap">{idea.description}</span>
        {critiquesOf(view, idea.id).map(({ author, weakness }) => (
          <Labeled key={author} tone="weakness" label={`${agentName(view, author)}의 지적`}>
            {weakness}
          </Labeled>
        ))}
      </span>
    </label>
  );
}
