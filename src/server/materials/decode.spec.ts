import { decodeText } from './decode';

test('UTF-8을 읽고 BOM을 뗀다', () => {
  expect(decodeText(Buffer.from('\ufeff한글'))).toBe('한글');
});
test('UTF-8이 아니면 EUC-KR로 읽는다', () => {
  expect(decodeText(Uint8Array.from([0xc7, 0xd1, 0xb1, 0xdb]))).toBe('한글');
});
