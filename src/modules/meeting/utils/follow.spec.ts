import { keepFollowing } from './follow';

test('조금만 올려도 멈추고 바닥에 닿으면 다시 따라간다', () => {
  expect(keepFollowing(true, { top: 480, previousTop: 500, gap: 20 })).toBe(false);
  expect(keepFollowing(false, { top: 500, previousTop: 480, gap: 0 })).toBe(true);
});
test('글이 늘거나 줄어서 생긴 움직임으로는 바뀌지 않는다', () => {
  expect(keepFollowing(true, { top: 500, previousTop: 500, gap: 60 })).toBe(true);
  expect(keepFollowing(true, { top: 450, previousTop: 500, gap: 0 })).toBe(true);
  expect(keepFollowing(false, { top: 510, previousTop: 500, gap: 300 })).toBe(false);
});
