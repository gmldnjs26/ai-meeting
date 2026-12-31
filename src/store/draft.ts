import { create } from 'zustand';

import type { Material } from '@/api/schema';

interface Draft {
  topic: string;
  note: string;
  files: readonly Material[];
}

interface DraftState extends Draft {
  update: (patch: Partial<Draft>) => void;
  addFile: (file: Material) => void;
  removeFile: (file: Material) => void;
  clear: () => void;
}

const EMPTY: Draft = { topic: '', note: '', files: [] };

/**
 * 작성 중인 주제와 자료. 지난 회의를 보고 돌아와도 남는다.
 * 저장소에는 쓰지 않는다 — 자료가 브라우저에 남지 않게 새로고침하면 지워진다.
 */
export const useDraft = create<DraftState>()((set) => ({
  ...EMPTY,
  update: (patch) => set(patch),
  addFile: (file) => set((state) => ({ files: [...state.files, file] })),
  removeFile: (file) => set((state) => ({ files: state.files.filter((f) => f !== file) })),
  clear: () => set(EMPTY),
}));
