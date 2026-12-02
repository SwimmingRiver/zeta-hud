// content script → service worker 메시지
export type ContentMessage = {
  type: 'content-ready';
  expandedCount: number;
  collapsedCount: number;
  latestCharacters: string[]; // 스모크 테스트용: 최신 펼친 상태창의 인물 이름
};

// service worker가 탭별로 chrome.storage.session에 기록하는 연결 상태
export interface TabConnection {
  roomId: string | null; // top URL /rooms/<uuid>
  frameConnected: boolean;
  expandedCount: number;
  collapsedCount: number;
  latestCharacters: string[];
  updatedAt: number;
}

export const tabKey = (tabId: number) => `tab:${tabId}`;
