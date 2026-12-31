/** UTF-8이 아니면 EUC-KR로 읽는다 — 한국어 Excel이 저장한 CSV */
export function decodeText(buffer: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder('euc-kr').decode(buffer);
  }
}
