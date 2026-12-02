import { setupPinPopup } from '../src/content/pinPopup';

const send = vi.fn(async () => {});
vi.stubGlobal('chrome', { runtime: { sendMessage: send } });
// jsdom에는 레이아웃이 없어 Range.getBoundingClientRect가 없다(실제 브라우저에는 있음).
Range.prototype.getBoundingClientRect ??= () => new DOMRect();

function selectText() {
  const text = document.getElementById('t')!.firstChild!;
  const range = document.createRange();
  range.setStart(text, 0);
  range.setEnd(text, 5);
  getSelection()!.removeAllRanges();
  getSelection()!.addRange(range);
}

const pointer = (type: string, altKey: boolean) =>
  document.getElementById('t')!.dispatchEvent(new MouseEvent(type, { bubbles: true, altKey, button: 0 }));

const tick = () => new Promise((r) => setTimeout(r, 0));

describe('핀 팝업: Option(Alt)+드래그로 통일', () => {
  let popup: ReturnType<typeof setupPinPopup>;
  beforeEach(() => {
    document.body.innerHTML = '<p id="t">레온이 은빛 열쇠를 건넸다.</p>';
    popup = setupPinPopup();
  });
  afterEach(() => popup.destroy());

  it('Alt를 누른 채 시작한 선택이면 팝업을 띄운다', async () => {
    pointer('pointerdown', true);
    selectText();
    pointer('pointerup', true);
    await tick();
    expect(popup.isOpen()).toBe(true);
  });

  it('그냥 드래그한 선택에는 팝업을 띄우지 않는다 (복사 등 평소 동작 방해 안 함)', async () => {
    pointer('pointerdown', false);
    selectText();
    pointer('pointerup', false);
    await tick();
    expect(popup.isOpen()).toBe(false);
  });

  it('드래그 도중에 Alt를 떼도, 시작할 때 눌렀으면 띄운다', async () => {
    pointer('pointerdown', true);
    selectText();
    pointer('pointerup', false);
    await tick();
    expect(popup.isOpen()).toBe(true);
  });

  it('Alt+클릭만 하고 선택이 없으면 띄우지 않는다', async () => {
    getSelection()!.removeAllRanges();
    pointer('pointerdown', true);
    pointer('pointerup', true);
    await tick();
    expect(popup.isOpen()).toBe(false);
  });
});

describe('altSelect와 함께 켰을 때 (실제 content script 구성)', () => {
  it('최근 메시지(메뉴 트리거)에서 Alt+드래그해도 팝업이 Alt를 인식한다', async () => {
    const { installAltSelect, MENU_TRIGGER } = await import('../src/content/altSelect');
    document.body.innerHTML = `<div class="${MENU_TRIGGER}"><p id="t">레온이 은빛 열쇠를 건넸다.</p></div>`;
    const popup = setupPinPopup(); // index.ts와 같은 순서: 팝업 먼저, 가로채기 나중
    const uninstall = installAltSelect(window);
    pointer('pointerdown', true);
    selectText();
    pointer('pointerup', true);
    await tick();
    expect(popup.isOpen()).toBe(true);
    uninstall();
    popup.destroy();
  });
});
