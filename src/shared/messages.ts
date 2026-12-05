import type { CardPatch, NewCard } from './cards';
import type { StatusSnapshot } from './types';

// content script → service worker
export type ContentMessage =
  | {
      type: 'status';
      visible: Omit<StatusSnapshot, 'capturedAt'>[]; // 현재 화면의 펼친 상태창 전체, DOM 순서
      collapsedCount: number;
      latestIsCollapsed: boolean; // 대화 끝이 보이고, DOM상 마지막 상태창이 접혀 있음 → 최신 턴을 못 읽었을 수 있음
      atEnd: boolean; // 화면에 대화 끝(최신 메시지)이 있음. 아니면 보이는 상태창은 예전 턴
    }
  | { type: 'pin'; card: NewCard };

// side panel → service worker (보드 쓰기는 모두 service worker에서 직렬로 처리)
export type PanelMessage =
  | { type: 'card-add'; roomId: string; card: NewCard }
  | { type: 'card-update'; roomId: string; id: string; patch: CardPatch }
  | { type: 'card-remove'; roomId: string; id: string };

// service worker가 탭별로 chrome.storage.session에 기록하는 연결 상태
export interface TabConnection {
  roomId: string | null;
  frameConnected: boolean;
  collapsedCount: number;
  latestIsCollapsed: boolean;
  updatedAt: number;
}

export const tabKey = (tabId: number) => `tab:${tabId}`;
