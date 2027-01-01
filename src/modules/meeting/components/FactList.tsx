import type { Fact } from '@/api/schema';
import { cn } from '@/lib/cn';

const VERDICTS = {
  confirmed: { label: '맞음', color: 'text-positive' },
  wrong: { label: '틀림', color: 'text-negative' },
  unknown: { label: '확인 못 함', color: 'text-label-secondary' },
} as const;

/** 웹에서 확인한 주장과 출처 */
export function FactList({ facts }: { facts: readonly Fact[] }) {
  return (
    <ul className="grid gap-4">
      {facts.map((fact) => (
        <li key={fact.id} className="grid gap-1">
          <p className="text-pretty">
            <b className={cn('mr-2', VERDICTS[fact.verdict].color)}>
              {VERDICTS[fact.verdict].label}
            </b>
            {fact.claim}
          </p>
          <p className="text-[15px] text-pretty whitespace-pre-wrap text-label-secondary">
            {fact.finding}
          </p>
          <Sources fact={fact} />
        </li>
      ))}
    </ul>
  );
}

/** 서버가 http(s) 주소만 남긴다 (`server/meetings/check.ts`) */
export function Sources({ fact }: { fact: Fact }) {
  if (fact.sources.length === 0) return null;
  return (
    <p className="flex flex-wrap gap-x-3 text-[13px]">
      {fact.sources.map(({ title, url }) => (
        <a
          key={url}
          href={url}
          target="_blank"
          rel="noreferrer"
          className="max-w-full truncate text-accent underline underline-offset-2"
        >
          {title || url}
        </a>
      ))}
    </p>
  );
}
