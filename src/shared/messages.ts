// content script → service worker 메시지
export type ContentMessage = {
  type: 'content-ready';
  statusWindowCount: number;
};

// service worker가 탭별로 chrome.storage.session에 기록하는 연결 상태
export interface TabConnection {
  roomId: string | null; // top URL /rooms/<uuid>
  frameConnected: boolean;
  statusWindowCount: number;
  updatedAt: number;
}

export const tabKey = (tabId: number) => `tab:${tabId}`;
