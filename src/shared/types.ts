export interface StatusField {
  label: string; // 이모지 제거한 라벨. 모르는 라벨도 그대로
  value: string;
}

export interface StatusCharacter {
  name: string;
  fields: StatusField[];
}

export interface StatusSnapshot {
  hash: string; // 장면+인물 필드 정규화 후 해시 (중복 제거용)
  scene: StatusField[];
  characters: StatusCharacter[];
  capturedAt: number;
}

// ── 수동 카드 (Step 3.5) ──
export type Category = 'character' | 'item' | 'relation' | 'place' | 'goal' | 'memo';

export interface StateCard {
  id: string;
  category: Category;
  title: string;
  status?: string;
  note: string;
  sourceText?: string;
  createdAt: number;
  updatedAt: number;
}

export interface StoryBoard {
  version: 1;
  roomId: string; // top URL /rooms/<uuid>
  plotTitle?: string;
  synopsis: string;
  snapshots: StatusSnapshot[]; // DOM 순서, 마지막이 최신
  cards: StateCard[];
}

export const boardKey = (roomId: string) => `board:${roomId}`;

export const emptyBoard = (roomId: string): StoryBoard => ({
  version: 1,
  roomId,
  synopsis: '',
  snapshots: [],
  cards: [],
});
