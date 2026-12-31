import type { MeetingView } from '@/api/schema';

import { STEPS, TALK_PHASES, type TalkPhase } from '../consts/steps';
import { MessageContent } from './MessageContent';
import { Speech } from './Speech';

export function Conversation({ view }: { view: MeetingView }) {
  return (
    <div className="grid gap-7">
      {TALK_PHASES.map((phase) => (
        <PhaseTalk key={phase} view={view} phase={phase} />
      ))}
    </div>
  );
}

/** 고르기 · 기획안 아래에 접어 둔 대화 */
export function Transcript({ view }: { view: MeetingView }) {
  return (
    <details className="group mt-7 border-t border-separator pt-4">
      <summary className="py-1 group-open:mb-4">전체 대화 보기</summary>
      <Conversation view={view} />
    </details>
  );
}

function PhaseTalk({ view, phase }: { view: MeetingView; phase: TalkPhase }) {
  const messages = view.messages.filter((m) => m.phase === phase);
  const waiting =
    view.status === phase
      ? view.agents.filter((a) => !messages.some((m) => m.author === a.id))
      : [];
  if (messages.length === 0 && waiting.length === 0) return null;

  return (
    <section className="grid gap-5">
      <h2 className="text-center text-[13px] text-label-secondary">
        {STEPS.find((step) => step.id === phase)?.label}
      </h2>
      {messages.map((message) => (
        <Speech key={message.author} view={view} author={message.author}>
          <MessageContent view={view} message={message} />
        </Speech>
      ))}
      {waiting.map((agent) => (
        <Speech key={agent.id} view={view} author={agent.id}>
          <p className="text-[13px] text-label-secondary motion-safe:animate-pulse">
            생각하고 있어요…
          </p>
        </Speech>
      ))}
    </section>
  );
}
