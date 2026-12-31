import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { MeetingRoom } from '@/modules/meeting/components/MeetingRoom';
import { meetingTitle } from '@/modules/meeting/utils/view';
import { findMeeting, viewOf } from '@/server/meetings/store';

export async function generateMetadata({ params }: PageProps<'/meetings/[id]'>): Promise<Metadata> {
  const meeting = findMeeting((await params).id);
  return meeting === undefined ? {} : { title: meetingTitle(meeting) };
}

export default async function MeetingPage({ params }: PageProps<'/meetings/[id]'>) {
  const meeting = findMeeting((await params).id);
  if (meeting === undefined) notFound();
  return <MeetingRoom key={meeting.id} initial={viewOf(meeting)} />;
}
