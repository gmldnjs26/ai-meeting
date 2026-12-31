import { cn } from '@/lib/cn';

/** 참가자 순서 → 색. Tailwind가 찾을 수 있게 클래스를 통째로 적는다 */
const TONES = [
  {
    text: 'text-agent-1',
    circle: 'border-agent-1/55 bg-agent-1/18',
    rail: 'border-agent-1',
    bubble: 'border-agent-1/40 bg-agent-1/14',
  },
  {
    text: 'text-agent-2',
    circle: 'border-agent-2/55 bg-agent-2/18',
    rail: 'border-agent-2',
    bubble: 'border-agent-2/40 bg-agent-2/14',
  },
  {
    text: 'text-agent-3',
    circle: 'border-agent-3/55 bg-agent-3/18',
    rail: 'border-agent-3',
    bubble: 'border-agent-3/40 bg-agent-3/14',
  },
  {
    text: 'text-agent-4',
    circle: 'border-agent-4/55 bg-agent-4/18',
    rail: 'border-agent-4',
    bubble: 'border-agent-4/40 bg-agent-4/14',
  },
  {
    text: 'text-agent-5',
    circle: 'border-agent-5/55 bg-agent-5/18',
    rail: 'border-agent-5',
    bubble: 'border-agent-5/40 bg-agent-5/14',
  },
];

export const toneOf = (index: number) => TONES[Math.max(index, 0) % TONES.length];

export function Avatar({
  name,
  index,
  small = false,
}: {
  name: string;
  index: number;
  small?: boolean;
}) {
  const tone = toneOf(index);
  return (
    <span
      aria-hidden
      className={cn(
        'grid shrink-0 place-items-center rounded-full border font-bold',
        small ? 'size-7 text-[13px]' : 'size-9',
        tone.text,
        tone.circle,
      )}
    >
      {[...name][0] ?? '?'}
    </span>
  );
}
