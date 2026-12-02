import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CAPTURED_ATTR, markCaptured, setHideCaptured, HIDE_ATTR } from '../src/content/hideStatus';
import { findStatusWindows, parseStatusWindow } from '../src/content/statusParser';

const fixture = (name: string) => readFileSync(resolve(import.meta.dirname, 'fixtures', name), 'utf-8');

beforeEach(() => {
  document.head.replaceChildren();
  document.documentElement.removeAttribute(HIDE_ATTR);
  document.body.innerHTML = `${fixture('status-collapsed.html')}<p>대사</p>${fixture('status-expanded.html')}`;
});

describe('markCaptured', () => {
  it('펼친(읽은) 상태창만 표시하고, 접힌 상태창은 남겨 둔다 (유저가 펼칠 수 있게)', () => {
    const [collapsed, expanded] = findStatusWindows(document.body);
    markCaptured(collapsed!, parseStatusWindow(collapsed!));
    markCaptured(expanded!, parseStatusWindow(expanded!));
    expect(collapsed!.hasAttribute(CAPTURED_ATTR)).toBe(false);
    expect(expanded!.hasAttribute(CAPTURED_ATTR)).toBe(true);
  });

  it('펼쳐 있던 상태창이 접히면 표시를 뗀다', () => {
    const [, expanded] = findStatusWindows(document.body);
    markCaptured(expanded!, parseStatusWindow(expanded!));
    markCaptured(expanded!, { kind: 'collapsed' });
    expect(expanded!.hasAttribute(CAPTURED_ATTR)).toBe(false);
  });
});

describe('setHideCaptured', () => {
  it('스타일은 한 번만 넣고, 켜고 끄기는 html 속성으로 한다', () => {
    setHideCaptured(document, true);
    setHideCaptured(document, true);
    expect(document.head.querySelectorAll('style').length).toBe(1);
    expect(document.documentElement.hasAttribute(HIDE_ATTR)).toBe(true);
    setHideCaptured(document, false);
    expect(document.documentElement.hasAttribute(HIDE_ATTR)).toBe(false);
  });

  it('숨겨도 DOM에는 남아 있어 계속 파싱된다', () => {
    const [, expanded] = findStatusWindows(document.body);
    markCaptured(expanded!, parseStatusWindow(expanded!));
    setHideCaptured(document, true);
    expect(findStatusWindows(document.body)).toHaveLength(2);
    expect(parseStatusWindow(expanded!).kind).toBe('expanded');
  });
});
