'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';

import { Button } from '@/modules/_common/components/Button';
import { ErrorText, Hint } from '@/modules/_common/components/Text';

import { STATUS_LABEL } from '../consts/steps';
import { useMeetingList } from '../hooks/use-meeting-list';

const POPOVER_ID = 'meeting-history';

export function HistoryMenu() {
  const [open, setOpen] = useState(false);
  const popoverRef = useRef<HTMLElement>(null);
  const { data, error } = useMeetingList(open);

  return (
    <>
      <Button popoverTarget={POPOVER_ID}>지난 회의</Button>
      <nav
        ref={popoverRef}
        id={POPOVER_ID}
        popover="auto"
        aria-label="지난 회의"
        onToggle={(event) => setOpen(event.newState === 'open')}
        className="inset-[72px_16px_auto_auto] m-0 max-h-[70vh] w-[min(420px,calc(100vw-32px))] overflow-auto rounded-xl border border-separator bg-surface-popover p-2 text-label shadow-2xl"
      >
        <ErrorText>{error?.message}</ErrorText>
        {data?.length === 0 && <Hint className="px-3 py-2">아직 회의가 없어요.</Hint>}
        {data?.map((meeting) => (
          <Link
            key={meeting.id}
            href={`/meetings/${meeting.id}`}
            prefetch={false}
            onClick={() => popoverRef.current?.hidePopover()}
            className="block rounded-lg px-3 py-2.5 hover:bg-fill-hover"
          >
            <b title={meeting.topic} className="block truncate">
              {meeting.title ?? meeting.topic}
            </b>
            <span className="text-[13px] text-label-secondary">
              {new Date(meeting.createdAt).toLocaleDateString('ko')} ·{' '}
              {STATUS_LABEL[meeting.status]}
            </span>
          </Link>
        ))}
      </nav>
    </>
  );
}
