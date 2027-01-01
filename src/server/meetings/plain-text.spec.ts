import { plainText, withoutBold } from './plain-text';

test('JSON으로 감싼 말은 꺼내고 나머지는 그대로 둔다', () => {
  expect(plainText('{"message": "저는 반대예요."}')).toBe('저는 반대예요.');
  for (const text of ['저는 반대예요.', '{예산} 안에서요.', '{"a": "1", "b": "2"}', '{"a": 1}']) {
    expect(plainText(text)).toBe(text);
  }
});

test('기획안 안쪽의 굵은 글씨 표시까지 뗀다', () => {
  const plan = { plan: ['**1주차:** 만든다', '2 ** 3'], risks: [{ text: '**위험**' }] };
  expect(withoutBold(plan)).toEqual({
    plan: ['1주차: 만든다', '2 ** 3'],
    risks: [{ text: '위험' }],
  });
});
