/**
 * 화면(DOM)에 대화의 끝(최신 메시지)이 들어 있는지 판단한다.
 *
 * 제타는 위로 많이 올리면 최신 메시지를 DOM에서 지운다(높이는 유지, 2026-12-05 확인).
 * 그래서 위로 올라가 있을 때 보이는 상태창은 "새 턴"이 아니라 "예전 턴"이다.
 * 채팅 스크롤 요소는 flex-direction: column-reverse라서 맨 아래가 scrollTop 0이고, 위로 갈수록 음수가 된다.
 */
export interface ScrollMetrics {
  scrollTop: number;
  scrollHeight: number;
  clientHeight: number;
  reversed: boolean; // column-reverse
}

export function distanceFromEnd(m: ScrollMetrics): number {
  return m.reversed ? Math.abs(m.scrollTop) : m.scrollHeight - m.scrollTop - m.clientHeight;
}

/** 맨 아래에서 한 화면 이내면 최신 메시지가 DOM에 있다고 본다. */
export function isNearEnd(m: ScrollMetrics): boolean {
  return distanceFromEnd(m) <= m.clientHeight;
}

function scrollContainerOf(el: Element): HTMLElement | null {
  for (let cur = el.parentElement; cur; cur = cur.parentElement) {
    const style = getComputedStyle(cur);
    if (/(auto|scroll)/.test(style.overflowY) && cur.scrollHeight > cur.clientHeight) return cur;
  }
  return null;
}

/** 스크롤 요소를 못 찾으면(스크롤할 만큼 길지 않은 대화) 끝이 보인다고 본다. */
export function isAtConversationEnd(anyMessage: Element | undefined): boolean {
  if (!anyMessage) return true;
  const box = scrollContainerOf(anyMessage);
  if (!box) return true;
  return isNearEnd({
    scrollTop: box.scrollTop,
    scrollHeight: box.scrollHeight,
    clientHeight: box.clientHeight,
    reversed: getComputedStyle(box).flexDirection === 'column-reverse',
  });
}
