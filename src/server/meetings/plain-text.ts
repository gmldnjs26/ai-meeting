/** Gemini는 가끔 할 말을 `{"message": "…"}`처럼 JSON으로 한 번 더 감싼다. 글이 하나뿐이면 꺼낸다 */
export function plainText(text: string): string {
  if (!text.trim().startsWith('{')) return text;
  try {
    const values = Object.values(JSON.parse(text) as object);
    return values.length === 1 && typeof values[0] === 'string' ? values[0] : text;
  } catch {
    return text;
  }
}

/** 화면이 마크다운을 그리지 않으므로 서기가 붙인 굵은 글씨 표시(`**`)를 값 안의 모든 글에서 뗀다 */
export const withoutBold = (value: unknown): unknown =>
  JSON.parse(JSON.stringify(value), (_, item: unknown) =>
    typeof item === 'string' ? item.replace(/\*\*([^*]+)\*\*/g, '$1') : item,
  );
