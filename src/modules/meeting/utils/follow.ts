/** 바닥에 붙은 것으로 보는 거리 */
const AT_BOTTOM_PX = 8;

/**
 * 스크롤한 뒤에도 새 글을 따라갈지 정한다. 조금이라도 위로 올리면 멈추고 바닥에 닿으면 다시 따라간다.
 * 바닥인지를 먼저 본다 — 내용이 줄어 위치가 당겨진 것은 사용자가 올린 것이 아니다.
 */
export function keepFollowing(
  following: boolean,
  { top, previousTop, gap }: { top: number; previousTop: number; gap: number },
): boolean {
  if (gap <= AT_BOTTOM_PX) return true;
  return top < previousTop ? false : following;
}
