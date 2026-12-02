import { installAltSelect, MENU_TRIGGER } from '../src/content/altSelect';

// 제타처럼 pointerdown에서 기본 동작을 막는 리스너(React 루트 컨테이너에 붙는 형태)를 흉내 낸다.
function setup() {
  document.body.innerHTML = `<div id="root"><div class="${MENU_TRIGGER}"><p id="msg">최근 메시지</p></div><p id="old">지난 메시지</p></div>`;
  const zeta = vi.fn((e: Event) => e.preventDefault());
  document.getElementById('root')!.addEventListener('pointerdown', zeta);
  return zeta;
}

const press = (id: string, init: MouseEventInit = {}) => {
  const e = new MouseEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, ...init });
  document.getElementById(id)!.dispatchEvent(e);
  return e;
};

describe('installAltSelect', () => {
  const uninstall = installAltSelect(window);
  afterAll(uninstall);

  it('Alt+누르기: 제타 리스너에 전달되지 않아 텍스트 선택이 막히지 않는다', () => {
    const zeta = setup();
    const e = press('msg', { altKey: true });
    expect(zeta).not.toHaveBeenCalled();
    expect(e.defaultPrevented).toBe(false);
  });

  it('Alt 없이 누르기: 제타 메뉴 동작은 그대로', () => {
    const zeta = setup();
    expect(press('msg').defaultPrevented).toBe(true);
    expect(zeta).toHaveBeenCalledOnce();
  });

  it('메뉴 트리거 밖이나 오른쪽 버튼은 건드리지 않는다', () => {
    const zeta = setup();
    press('old', { altKey: true });
    press('msg', { altKey: true, button: 2 });
    expect(zeta).toHaveBeenCalledTimes(2);
  });
});
