import { CATEGORIES, CATEGORY_LABELS } from '../shared/cards';
import type { ContentMessage } from '../shared/messages';
import type { Category } from '../shared/types';

/**
 * 텍스트 선택 → "📌 보드에 핀" → 카테고리 선택 → 카드 생성.
 * 제타 스타일과 서로 섞이지 않게 Shadow DOM 안에 그린다. React 없이 작은 DOM으로 만든다(content 번들 크기).
 */
const CSS = `
  :host { all: initial; }
  .pop { position: fixed; z-index: 2147483647; display: flex; flex-wrap: wrap; gap: 4px; max-width: 280px;
    padding: 6px; border-radius: 10px; background: #232328; color: #ececf0; box-shadow: 0 4px 16px rgba(0,0,0,.4);
    font: 13px/1.4 system-ui, -apple-system, 'Apple SD Gothic Neo', sans-serif; }
  .pop[hidden] { display: none; } /* .pop의 display:flex가 hidden 기본 스타일을 덮어쓰므로 명시 */
  button { all: unset; cursor: pointer; padding: 3px 9px; border-radius: 6px; background: #34343a; }
  button:hover, button:focus-visible { background: #6b4eff; }
  .done { padding: 3px 6px; }
`;

export function setupPinPopup() {
  const host = document.createElement('div');
  host.id = 'zeta-hud-pin';
  const shadow = host.attachShadow({ mode: 'closed' });
  shadow.innerHTML = `<style>${CSS}</style><div class="pop" hidden></div>`;
  const pop = shadow.querySelector<HTMLDivElement>('.pop')!;
  document.body.append(host);

  let text = '';
  const hide = () => {
    pop.hidden = true;
    text = '';
  };

  const showAt = (rect: DOMRect) => {
    pop.hidden = false;
    const top = rect.bottom + 6 + pop.offsetHeight > innerHeight ? rect.top - pop.offsetHeight - 6 : rect.bottom + 6;
    pop.style.top = `${Math.max(4, top)}px`;
    pop.style.left = `${Math.min(Math.max(4, rect.left), innerWidth - pop.offsetWidth - 4)}px`;
  };

  const renderPinButton = () => {
    pop.replaceChildren();
    const btn = document.createElement('button');
    btn.textContent = '📌 보드에 핀';
    btn.onclick = renderCategories;
    pop.append(btn);
  };

  const renderCategories = () => {
    pop.replaceChildren();
    for (const cat of CATEGORIES) {
      const btn = document.createElement('button');
      btn.textContent = CATEGORY_LABELS[cat];
      btn.onclick = () => pin(cat);
      pop.append(btn);
    }
  };

  const pin = (category: Category) => {
    const msg: ContentMessage = { type: 'pin', card: { category, sourceText: text } };
    chrome.runtime.sendMessage(msg).catch(() => {});
    pop.replaceChildren(Object.assign(document.createElement('span'), { className: 'done', textContent: '✓ 보드에 추가됨' }));
    setTimeout(hide, 1000);
  };

  // Option(Alt)을 누른 채 시작한 선택에서만 팝업을 띄운다. 그냥 드래그(복사 등)에는 끼어들지 않는다.
  // altSelect가 window 캡처에서 Alt+pointerdown 전달을 멈추므로, 이 리스너는 그보다 먼저(window 캡처, 먼저 등록) 받아야 한다.
  let altAtDown = false;
  const onPointerDown = (e: PointerEvent | MouseEvent) => {
    if (e.composedPath().includes(host)) return; // 팝업 안 클릭
    altAtDown = e.altKey;
  };

  const onPointerUp = (e: PointerEvent | MouseEvent) => {
    if (e.composedPath().includes(host)) return;
    const wanted = altAtDown;
    altAtDown = false;
    // 클릭 직후 selection이 확정되도록 한 틱 미룬다.
    setTimeout(() => {
      const sel = getSelection();
      const selected = sel && !sel.isCollapsed ? sel.toString().trim() : '';
      if (!wanted || !selected || !sel?.rangeCount) return hide();
      text = selected;
      renderPinButton();
      showAt(sel.getRangeAt(0).getBoundingClientRect());
    });
  };

  const onKeyUp = (e: KeyboardEvent) => e.key === 'Escape' && hide();

  window.addEventListener('pointerdown', onPointerDown, { capture: true });
  // mouseup이 아니라 pointerup: 제타가 pointerdown을 preventDefault하는 메시지에서는 mouseup이 발생하지 않는다.
  window.addEventListener('pointerup', onPointerUp, { capture: true });
  document.addEventListener('keyup', onKeyUp);
  document.addEventListener('scroll', hide, { capture: true, passive: true });

  return {
    isOpen: () => !pop.hidden,
    destroy: () => {
      window.removeEventListener('pointerdown', onPointerDown, { capture: true });
      window.removeEventListener('pointerup', onPointerUp, { capture: true });
      document.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('scroll', hide, { capture: true });
      host.remove();
    },
  };
}
