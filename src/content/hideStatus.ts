import type { ParseResult } from './statusParser';

/**
 * 대화창 속 상태창 숨기기 (옵션, 기본 꺼짐).
 *
 * - 제타 버튼을 대신 누르지 않고 CSS로 화면에서만 감춘다. DOM에는 남아 있어 파서는 계속 읽는다.
 * - 숨기는 대상은 "이미 읽은(펼친) 상태창"뿐이다. 접힌 상태창까지 숨기면 유저가 펼칠 방법이 없어
 *   그 턴을 영영 읽지 못한다.
 */
export const CAPTURED_ATTR = 'data-zeta-hud-captured';
export const HIDE_ATTR = 'data-zeta-hud-hide';
const STYLE_ID = 'zeta-hud-style';

export function markCaptured(win: Element, result: ParseResult) {
  win.toggleAttribute(CAPTURED_ATTR, result.kind === 'expanded');
}

export function setHideCaptured(doc: Document, hide: boolean) {
  if (!doc.getElementById(STYLE_ID)) {
    const style = doc.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `html[${HIDE_ATTR}] [${CAPTURED_ATTR}] { display: none !important; }`;
    doc.head.append(style);
  }
  doc.documentElement.toggleAttribute(HIDE_ATTR, hide);
}
