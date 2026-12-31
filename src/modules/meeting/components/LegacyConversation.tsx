import type { MeetingView } from '@/api/schema';

import { LEGACY_PHASES } from '../consts/steps';
import { LegacyMessageContent } from './LegacyMessageContent';
import { Speech } from './Speech';

/** 토론 방식 이전의 회의 기록. 단계마다 모두가 한 번씩 길게 말했다 */
export function LegacyConversation({ view }: { view: MeetingView }) {
  return (
    <div className="grid gap-7">
      {LEGACY_PHASES.map(({ id, label }) => {
        const messages = view.messages.filter((m) => m.phase === id);
        if (messages.length === 0) return null;
        return (
          <section key={id} className="grid gap-5">
            <h2 className="text-center text-[13px] text-label-secondary">{label}</h2>
            {messages.map((message) => (
              <Speech key={message.author} view={view} author={message.author}>
                <LegacyMessageContent view={view} message={message} />
              </Speech>
            ))}
          </section>
        );
      })}
    </div>
  );
}
