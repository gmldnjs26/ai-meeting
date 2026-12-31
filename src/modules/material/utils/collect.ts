import type { Material } from '@/api/schema';

/** 붙여 넣은 글과 파일을 한 목록으로. 빈 글은 넣지 않는다 */
export function collectMaterials(note: string, files: readonly Material[]): Material[] {
  const text = note.trim();
  return [...(text === '' ? [] : [{ name: '붙여 넣은 자료', text }]), ...files];
}

export const countChars = (materials: readonly Material[]) =>
  materials.reduce((sum, m) => sum + m.text.length, 0);
