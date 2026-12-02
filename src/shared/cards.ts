import type { Category, StateCard, StoryBoard } from './types';

export const CATEGORY_LABELS: Record<Category, string> = {
  character: '인물',
  item: '아이템',
  relation: '관계',
  place: '장소',
  goal: '목표·단서',
  memo: '메모',
};
export const CATEGORIES = Object.keys(CATEGORY_LABELS) as Category[];

const MAX_SOURCE = 500;
const MAX_TITLE = 20;

export function titleFromText(text: string): string {
  const line = (text.split('\n').find((l) => l.trim()) ?? '').replace(/\s+/g, ' ').trim();
  return line.length > MAX_TITLE ? `${line.slice(0, MAX_TITLE)}…` : line;
}

export interface NewCard {
  category: Category;
  sourceText?: string;
}

export function addCard(board: StoryBoard, input: NewCard, now: number, id: string): StoryBoard {
  const source = input.sourceText?.trim().slice(0, MAX_SOURCE);
  const card: StateCard = {
    id,
    category: input.category,
    title: source ? titleFromText(source) : '',
    note: '',
    ...(source ? { sourceText: source } : {}),
    createdAt: now,
    updatedAt: now,
  };
  return { ...board, cards: [...board.cards, card] };
}

export type CardPatch = Partial<Pick<StateCard, 'category' | 'title' | 'status' | 'note'>>;

export function updateCard(board: StoryBoard, id: string, patch: CardPatch, now: number): StoryBoard {
  if (!board.cards.some((c) => c.id === id)) return board;
  // 메시지로 들어온 값이므로 허용된 필드만 반영한다(id·createdAt 덮어쓰기 방지).
  const { category, title, status, note } = patch;
  const safe = Object.fromEntries(
    Object.entries({ category, title, status, note }).filter(([, v]) => v !== undefined),
  ) as CardPatch;
  return { ...board, cards: board.cards.map((c) => (c.id === id ? { ...c, ...safe, updatedAt: now } : c)) };
}

export function removeCard(board: StoryBoard, id: string): StoryBoard {
  if (!board.cards.some((c) => c.id === id)) return board;
  return { ...board, cards: board.cards.filter((c) => c.id !== id) };
}
