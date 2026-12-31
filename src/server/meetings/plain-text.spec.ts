import { plainText } from './plain-text';

test('JSON으로 감싼 말은 꺼내고 나머지는 그대로 둔다', () => {
  expect(plainText('{"message": "저는 반대예요."}')).toBe('저는 반대예요.');
  for (const text of ['저는 반대예요.', '{예산} 안에서요.', '{"a": "1", "b": "2"}', '{"a": 1}']) {
    expect(plainText(text)).toBe(text);
  }
});
