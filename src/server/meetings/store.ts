import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Meeting, MeetingSummary, MeetingView } from '@/api/schema';

import { dataDir } from '../config';
import { writeData } from '../files';
import { restoreMeeting } from './restore';

interface Listener {
  send: (view: MeetingView) => void;
  end: () => void;
}
interface State {
  meetings: Map<string, Meeting>;
  listeners: Map<string, Set<Listener>>;
  /** 엔진이 돌고 있는 회의. 같은 회의를 두 번 돌리지 않는다 */
  running: Set<string>;
}

/**
 * 진행 중인 회의는 메모리에 있다. Next는 페이지와 라우트 핸들러를 따로 묶어 모듈이 여러 벌 생길 수 있으므로
 * `globalThis`에 하나만 둔다 — 아니면 한쪽이 진행한 회의를 다른 쪽이 모른다.
 */
const holder = globalThis as typeof globalThis & { __aiMeeting?: State };
const state = () => (holder.__aiMeeting ??= createState());

function createState(): State {
  const created: State = { meetings: readMeetings(), listeners: new Map(), running: new Set() };
  // Next는 열린 연결이 모두 끝나야 꺼진다. SSE를 닫지 않으면 회의 화면이 열려 있는 동안 Ctrl+C가 듣지 않는다
  const endAll = () => {
    for (const group of created.listeners.values()) for (const { end } of [...group]) end();
  };
  process.once('SIGINT', endAll);
  process.once('SIGTERM', endAll);
  return created;
}

function readMeetings(): Map<string, Meeting> {
  mkdirSync(dataDir(), { recursive: true });
  const meetings = new Map<string, Meeting>();
  for (const file of readdirSync(dataDir())) {
    if (!/^[0-9a-f-]{36}\.json$/.test(file)) continue;
    try {
      const meeting = restoreMeeting(JSON.parse(readFileSync(join(dataDir(), file), 'utf8')));
      meetings.set(meeting.id, meeting);
    } catch (error) {
      console.error(`[meetings] ${file}의 형태가 맞지 않아 목록에서 뺀다`, error);
    }
  }
  return meetings;
}

/** 자료 원문은 길 수 있어서 화면에는 이름과 길이만 보낸다 */
export const viewOf = (meeting: Meeting): MeetingView => ({
  ...meeting,
  materials: meeting.materials.map(({ name, text }) => ({ name, length: text.length })),
});

export const runningMeetings = () => state().running;

export const findMeeting = (id: string) => state().meetings.get(id);

export const listMeetings = (): MeetingSummary[] =>
  [...state().meetings.values()]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(({ id, topic, status, createdAt, result }) => ({
      id,
      topic,
      status,
      createdAt,
      title: result?.title ?? null,
    }));

export function saveMeeting(meeting: Meeting) {
  state().meetings.set(meeting.id, meeting);
  writeData(`${meeting.id}.json`, JSON.stringify(meeting, null, 2));
  for (const { send } of state().listeners.get(meeting.id) ?? []) send(viewOf(meeting));
}

export function subscribe(id: string, listener: Listener): () => void {
  const { listeners } = state();
  const group = listeners.get(id) ?? new Set<Listener>();
  listeners.set(id, group.add(listener));
  return () => group.delete(listener);
}
