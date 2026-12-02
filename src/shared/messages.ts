import type { StatusSnapshot } from './types';

// content script → service worker
export type ContentMessage = {
  type: 'status';
  visible: Omit<StatusSnapshot, 'capturedAt'>[]; // 현재 화면의 펼친 상태창 전체, DOM 순서
  collapsedCount: number;
  latestIsCollapsed: boolean; // DOM상 마지막 상태창이 접혀 있음 → 최신 턴을 못 읽었을 수 있음
};

// service worker가 탭별로 chrome.storage.session에 기록하는 연결 상태
export interface TabConnection {
  roomId: string | null;
  frameConnected: boolean;
  collapsedCount: number;
  latestIsCollapsed: boolean;
  updatedAt: number;
}

export const tabKey = (tabId: number) => `tab:${tabId}`;
