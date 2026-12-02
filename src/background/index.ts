import { tabKey, type ContentMessage, type TabConnection } from '../shared/messages';
import { extractRoomId } from '../shared/room';
import { mergeTimeline } from '../shared/timeline';
import { boardKey, emptyBoard, type StoryBoard } from '../shared/types';

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(console.error);

async function updateTab(tabId: number, patch: Partial<TabConnection>) {
  const key = tabKey(tabId);
  const prev = (await chrome.storage.session.get(key))[key] as TabConnection | undefined;
  const next: TabConnection = {
    roomId: null,
    frameConnected: false,
    collapsedCount: 0,
    latestIsCollapsed: false,
    ...prev,
    ...patch,
    updatedAt: Date.now(),
  };
  await chrome.storage.session.set({ [key]: next });
}

// 같은 보드에 대한 읽기-병합-쓰기가 겹치면 한쪽 결과가 사라지므로 직렬화한다.
let queue: Promise<unknown> = Promise.resolve();
function serial<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => {});
  return run;
}

async function saveVisible(roomId: string, msg: ContentMessage) {
  const key = boardKey(roomId);
  const board = ((await chrome.storage.local.get(key))[key] as StoryBoard | undefined) ?? emptyBoard(roomId);
  const visible = msg.visible.map((s) => ({ ...s, capturedAt: 0 }));
  const snapshots = mergeTimeline(board.snapshots, visible, Date.now());
  if (snapshots.length === board.snapshots.length) return; // 새로 추가된 턴 없음
  await chrome.storage.local.set({ [key]: { ...board, snapshots } satisfies StoryBoard });
}

chrome.runtime.onMessage.addListener((msg: ContentMessage, sender) => {
  const tab = sender.tab;
  if (msg.type !== 'status' || tab?.id === undefined) return;
  // iframe 안 content script는 top URL을 모르므로 여기서 sender.tab.url로 대화 키를 정한다.
  const roomId = extractRoomId(tab.url);
  void updateTab(tab.id, {
    roomId,
    frameConnected: true,
    collapsedCount: msg.collapsedCount,
    latestIsCollapsed: msg.latestIsCollapsed,
  });
  if (roomId) void serial(() => saveVisible(roomId, msg));
});

// SPA 내 이동으로 top URL만 바뀌는 경우에도 대화 키를 갱신한다.
chrome.tabs.onUpdated.addListener((tabId, info) => {
  if (info.url) void updateTab(tabId, { roomId: extractRoomId(info.url) });
});

chrome.tabs.onRemoved.addListener((tabId) => {
  void chrome.storage.session.remove(tabKey(tabId));
});
