import type { StatusField, StatusSnapshot } from './types';

export const ITEMS_LABEL = '소지품';

export interface FieldChange {
  prev: string; // 이전 턴 값 (새로 생긴 필드면 '')
}

export interface CharacterDiff {
  isNew: boolean;
  fields: Record<string, FieldChange>;
  items?: { gained: string[]; lost: string[] };
}

export interface SnapshotDiff {
  scene: Record<string, FieldChange>;
  characters: Record<string, CharacterDiff>;
  departed: string[]; // 이전 턴엔 있었는데 이번 턴에 없는 인물
}

/** "단검, 횃불(불 꺼짐)" → ["단검", "횃불(불 꺼짐)"]. 괄호 안 쉼표는 나누지 않는다. "없음…"은 빈 목록. */
export function splitItems(value: string): string[] {
  if (/^없음(\s|\(|$)/.test(value.trim())) return [];
  const items: string[] = [];
  let depth = 0;
  let buf = '';
  for (const ch of value) {
    if ('([{（'.includes(ch)) depth++;
    else if (')]}）'.includes(ch)) depth = Math.max(0, depth - 1);
    if ((ch === ',' || ch === '、') && depth === 0) {
      items.push(buf);
      buf = '';
    } else buf += ch;
  }
  items.push(buf);
  return items.map((s) => s.trim()).filter(Boolean);
}

function diffFields(prev: StatusField[], next: StatusField[]): Record<string, FieldChange> {
  const before = new Map(prev.map((f) => [f.label, f.value]));
  const changes: Record<string, FieldChange> = {};
  for (const f of next) {
    const old = before.get(f.label);
    if (old !== f.value) changes[f.label] = { prev: old ?? '' };
  }
  return changes;
}

function diffItems(prev: string, next: string) {
  const a = splitItems(prev);
  const b = splitItems(next);
  const gained = b.filter((x) => !a.includes(x));
  const lost = a.filter((x) => !b.includes(x));
  return gained.length || lost.length ? { gained, lost } : undefined;
}

export function diffSnapshots(prev: StatusSnapshot | undefined, next: StatusSnapshot): SnapshotDiff {
  const characters: Record<string, CharacterDiff> = {};
  if (!prev) {
    for (const c of next.characters) characters[c.name] = { isNew: false, fields: {} };
    return { scene: {}, characters, departed: [] };
  }

  const prevChars = new Map(prev.characters.map((c) => [c.name, c]));
  for (const c of next.characters) {
    const old = prevChars.get(c.name);
    if (!old) {
      characters[c.name] = { isNew: true, fields: {} };
      continue;
    }
    const fields = diffFields(old.fields, c.fields);
    const diff: CharacterDiff = { isNew: false, fields };
    if (fields[ITEMS_LABEL]) {
      const items = diffItems(fields[ITEMS_LABEL].prev, c.fields.find((f) => f.label === ITEMS_LABEL)!.value);
      if (items) diff.items = items;
    }
    characters[c.name] = diff;
  }

  const names = new Set(next.characters.map((c) => c.name));
  return {
    scene: diffFields(prev.scene, next.scene),
    characters,
    departed: prev.characters.map((c) => c.name).filter((n) => !names.has(n)),
  };
}
