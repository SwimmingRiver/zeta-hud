import type { StatusCharacter, StatusField, StatusSnapshot } from '../shared/types';

/**
 * 제타 상태창 파서. (DESIGN.md 3.1 "상태창 DOM 구조")
 *
 * Tailwind 클래스는 디자인 변경에 깨지기 쉬우므로 쓰지 않고 구조만 본다.
 * - 필드: 자식이 span 두 개(라벨, 값)이고 그 사이에 공백 텍스트만 있는 요소
 * - 인물 이름: 필드 밖에 있는 자식 없는 span (이모지 라벨이 없음)
 * - 상태창 루트: 셰브론(svg)을 담은 button을 직접 자식으로 가진 가장 가까운 조상
 * - 접힘: 필드가 셰브론 button 안에 들어 있음 (접히면 button이 내용 전체를 감싼다)
 */

export const KNOWN_LABELS = ['날짜', '시간', '장소', '컨디션', '관계성', '소지품'] as const;
const KNOWN = new Set<string>(KNOWN_LABELS);

export type ParseResult = { kind: 'expanded'; snapshot: Omit<StatusSnapshot, 'capturedAt'> } | { kind: 'collapsed' };

const EMOJI_RE = /[\p{Extended_Pictographic}\p{Emoji_Modifier}‍︎️⃣]/gu;

export function stripEmoji(text: string): string {
  return normalize(text.replace(EMOJI_RE, ''));
}

function normalize(text: string): string {
  return text.replace(/[\s ]+/g, ' ').trim();
}

/** 필드 요소면 [라벨 span, 값 span], 아니면 null */
function asField(el: Element): [Element, Element] | null {
  const kids = el.children;
  if (kids.length !== 2 || kids[0]!.tagName !== 'SPAN' || kids[1]!.tagName !== 'SPAN') return null;
  for (const node of el.childNodes) {
    if (node.nodeType === Node.TEXT_NODE && normalize(node.textContent ?? '') !== '') return null;
  }
  if (stripEmoji(kids[0]!.textContent ?? '') === '') return null;
  return [kids[0]!, kids[1]!];
}

function readField(el: Element): StatusField | null {
  const pair = asField(el);
  if (!pair) return null;
  return { label: stripEmoji(pair[0].textContent ?? ''), value: normalize(pair[1].textContent ?? '') };
}

function chevronButtonOf(root: Element): Element | null {
  for (const child of root.children) {
    if (child.tagName === 'BUTTON' && child.querySelector('svg')) return child;
  }
  return null;
}

function statusRootOf(field: Element): Element | null {
  for (let el = field.parentElement; el; el = el.parentElement) {
    if (chevronButtonOf(el)) return el;
  }
  return null;
}

/** root 아래의 상태창 루트들을 DOM 순서대로 반환한다. 알려진 라벨이 하나 이상 있어야 상태창으로 본다. */
export function findStatusWindows(root: ParentNode): Element[] {
  const found = new Set<Element>();
  for (const el of root.querySelectorAll('span, div')) {
    const field = readField(el);
    if (!field || !KNOWN.has(field.label)) continue;
    const win = statusRootOf(el);
    if (win) found.add(win);
  }
  // querySelectorAll이 문서 순서이므로 Set 삽입 순서 = 첫 필드 기준 DOM 순서
  return [...found];
}

export function parseStatusWindow(win: Element): ParseResult {
  const chevron = chevronButtonOf(win);
  const scene: StatusField[] = [];
  const characters: StatusCharacter[] = [];
  let current: StatusCharacter | null = null;
  let lastField: Element | null = null;

  const walker = win.ownerDocument.createTreeWalker(win, NodeFilter.SHOW_ELEMENT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node as Element;
    // 필드 내부(라벨·값과 그 안의 중첩 요소)는 이미 읽었으므로 건너뛴다.
    if (lastField?.contains(el)) continue;
    const field = readField(el);
    if (field) {
      if (chevron?.contains(el)) return { kind: 'collapsed' };
      (current ? current.fields : scene).push(field);
      lastField = el;
      continue;
    }
    if (el.tagName === 'SPAN' && el.children.length === 0) {
      const name = normalize(el.textContent ?? '');
      if (name) characters.push((current = { name, fields: [] }));
    }
  }

  return { kind: 'expanded', snapshot: { hash: hashSnapshot(scene, characters), scene, characters } };
}

function hashSnapshot(scene: StatusField[], characters: StatusCharacter[]): string {
  const text = JSON.stringify([scene, characters]);
  // FNV-1a 32bit: 동기·의존성 없음. 같은 대화 안 중복 제거 용도라 충돌 확률은 무시 가능.
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}
