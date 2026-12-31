import type { LegacyMessage, MeetingView } from '@/api/schema';

import { IdeaQuote } from './IdeaQuote';
import { Labeled } from './Labeled';

/** 말풍선 안의 내용. 한 발언에 아이디어 · 비판 · 발전안이 여러 개 들어 있다 */
export function LegacyMessageContent({
  view,
  message,
}: {
  view: MeetingView;
  message: LegacyMessage;
}) {
  return (
    <div className="divide-y divide-separator rounded-xl rounded-tl-sm border border-separator bg-well px-4">
      {itemsOf(view, message).map((item, index) => (
        <div key={index} className="grid gap-2 py-4">
          {item}
        </div>
      ))}
    </div>
  );
}

function itemsOf(view: MeetingView, message: LegacyMessage): React.ReactNode[] {
  switch (message.phase) {
    case 'ideate':
      return message.content.ideas.map((idea) => (
        <>
          <h4 className="font-bold">{idea.title}</h4>
          <p className="whitespace-pre-wrap">{idea.description}</p>
        </>
      ));
    case 'critique':
      return message.content.critiques.map((critique) => (
        <>
          <IdeaQuote view={view} ideaId={critique.ideaId} />
          <Labeled tone="weakness" label="약점">
            {critique.weakness}
          </Labeled>
          <Labeled tone="improvement" label="개선안">
            {critique.improvement}
          </Labeled>
        </>
      ));
    case 'refine':
      return message.content.proposals.map((proposal) => (
        <>
          <IdeaQuote view={view} ideaId={proposal.ideaId} />
          <p className="whitespace-pre-wrap">{proposal.proposal}</p>
          <Labeled tone="improvement" label="바꾼 점">
            {proposal.changed}
          </Labeled>
          <Labeled tone="weakness" label="남은 우려">
            {proposal.remainingConcern}
          </Labeled>
        </>
      ));
    case 'summarize':
      return []; // 기획안은 PlanView가 그린다
  }
}
