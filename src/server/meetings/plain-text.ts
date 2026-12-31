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
