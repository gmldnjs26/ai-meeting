import { notFound } from 'next/navigation';

import { MeetingRoom } from '@/modules/meeting/components/MeetingRoom';
import { findMeeting, viewOf } from '@/server/meetings/store';

export default async function MeetingPage({ params }: PageProps<'/meetings/[id]'>) {
  const meeting = findMeeting((await params).id);
  if (meeting === undefined) notFound();
  return <MeetingRoom key={meeting.id} initial={viewOf(meeting)} />;
}
