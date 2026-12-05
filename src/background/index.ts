import { addCard, removeCard, updateCard } from '../shared/cards';
import { tabKey, type ContentMessage, type PanelMessage, type TabConnection } from '../shared/messages';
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

// 보드 읽기-수정-쓰기가 겹치면 한쪽 변경이 사라진다(예: 카드 편집 중 상태창 병합).
// 그래서 모든 보드 쓰기를 이 큐 하나로 직렬화한다. 패널도 storage에 직접 쓰지 않고 메시지를 보낸다.
let queue: Promise<unknown> = Promise.resolve();
function mutateBoard(roomId: string, fn: (board: StoryBoard) => StoryBoard) {
  const task = async () => {
    const key = boardKey(roomId);
    const board = ((await chrome.storage.local.get(key))[key] as StoryBoard | undefined) ?? emptyBoard(roomId);
    const next = fn(board);
    if (next !== board) await chrome.storage.local.set({ [key]: next });
  };
  const run = queue.then(task, task);
  queue = run.catch(console.error);
  return run;
}

function onContentMessage(msg: ContentMessage, tab: chrome.tabs.Tab & { id: number }) {
  // iframe 안 content script는 top URL을 모르므로 여기서 sender.tab.url로 대화 키를 정한다.
  const roomId = extractRoomId(tab.url);
  if (msg.type === 'status') {
    void updateTab(tab.id, {
      roomId,
      frameConnected: true,
      collapsedCount: msg.collapsedCount,
      latestIsCollapsed: msg.latestIsCollapsed,
    });
    if (!roomId) return;
    const visible = msg.visible.map((s) => ({ ...s, capturedAt: 0 }));
    void mutateBoard(roomId, (board) => {
      const snapshots = mergeTimeline(board.snapshots, visible, Date.now(), msg.atEnd);
      return snapshots.length === board.snapshots.length ? board : { ...board, snapshots };
    });
  } else if (msg.type === 'pin' && roomId) {
    void mutateBoard(roomId, (b) => addCard(b, msg.card, Date.now(), crypto.randomUUID()));
  }
}

function onPanelMessage(msg: PanelMessage) {
  const now = Date.now();
  if (msg.type === 'card-add') void mutateBoard(msg.roomId, (b) => addCard(b, msg.card, now, crypto.randomUUID()));
  if (msg.type === 'card-update') void mutateBoard(msg.roomId, (b) => updateCard(b, msg.id, msg.patch, now));
  if (msg.type === 'card-remove') void mutateBoard(msg.roomId, (b) => removeCard(b, msg.id));
}

chrome.runtime.onMessage.addListener((msg: ContentMessage | PanelMessage, sender) => {
  if (sender.id !== chrome.runtime.id) return;
  const tab = sender.tab;
  if (tab?.id !== undefined) onContentMessage(msg as ContentMessage, tab as chrome.tabs.Tab & { id: number });
  else onPanelMessage(msg as PanelMessage);
});

// SPA 내 이동으로 top URL만 바뀌는 경우에도 대화 키를 갱신한다.
chrome.tabs.onUpdated.addListener((tabId, info) => {
  if (info.url) void updateTab(tabId, { roomId: extractRoomId(info.url) });
});

chrome.tabs.onRemoved.addListener((tabId) => {
  void chrome.storage.session.remove(tabKey(tabId));
});
