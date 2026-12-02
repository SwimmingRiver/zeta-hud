/**
 * 최근(삭제 가능한) 메시지에서 Alt+드래그로 텍스트를 선택할 수 있게 한다.
 *
 * 원인 (2026-12-02 실제 화면 진단):
 * - 삭제 가능한 메시지는 메뉴 트리거(`.message-context-menu-trigger`)에서 제타가 pointerdown을 preventDefault한다.
 *   그래서 브라우저가 텍스트 선택을 시작하지 못하고, 뒤따르는 mousedown/mouseup도 발생하지 않는다.
 * - 지난 메시지는 같은 트리거지만 preventDefault하지 않아 드래그가 된다.
 *
 * 대응: 유저가 Alt를 누른 채 왼쪽 버튼으로 누른 경우에만, window 캡처 단계에서 이벤트 전달을 멈춰
 * 제타 리스너(React 루트 컨테이너)가 기본 동작을 막지 못하게 한다. Alt 없이 누르면 제타 메뉴는 그대로 동작한다.
 * 클래스명이 바뀌면 이 기능만 조용히 꺼진다(패널의 직접 추가로 대체 가능).
 */
export const MENU_TRIGGER = 'message-context-menu-trigger';

export function installAltSelect(win: Window): () => void {
  const onPointerDown = (e: Event) => {
    const me = e as MouseEvent;
    if (!me.altKey || me.button !== 0) return;
    if (!(me.target instanceof Element) || !me.target.closest(`.${MENU_TRIGGER}`)) return;
    e.stopImmediatePropagation();
  };
  win.addEventListener('pointerdown', onPointerDown, { capture: true });
  return () => win.removeEventListener('pointerdown', onPointerDown, { capture: true });
}
