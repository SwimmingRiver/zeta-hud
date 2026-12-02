import { tabKey, type ContentMessage, type TabConnection } from '../shared/messages';
import { extractRoomId } from '../shared/room';

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(console.error);

async function updateTab(tabId: number, patch: Partial<TabConnection>) {
  const key = tabKey(tabId);
  const prev = (await chrome.storage.session.get(key))[key] as TabConnection | undefined;
  const next: TabConnection = {
    roomId: null,
    frameConnected: false,
    expandedCount: 0,
    collapsedCount: 0,
    latestCharacters: [],
    ...prev,
    ...patch,
    updatedAt: Date.now(),
  };
  await chrome.storage.session.set({ [key]: next });
}

chrome.runtime.onMessage.addListener((msg: ContentMessage, sender) => {
  const tab = sender.tab;
  if (msg.type !== 'content-ready' || tab?.id === undefined) return;
  // iframe 안 content script는 top URL을 모르므로 여기서 sender.tab.url로 대화 키를 정한다.
  void updateTab(tab.id, {
    roomId: extractRoomId(tab.url),
    frameConnected: true,
    expandedCount: msg.expandedCount,
    collapsedCount: msg.collapsedCount,
    latestCharacters: msg.latestCharacters,
  });
});

// SPA 내 이동으로 top URL만 바뀌는 경우에도 대화 키를 갱신한다.
chrome.tabs.onUpdated.addListener((tabId, info) => {
  if (info.url) void updateTab(tabId, { roomId: extractRoomId(info.url) });
});

chrome.tabs.onRemoved.addListener((tabId) => {
  void chrome.storage.session.remove(tabKey(tabId));
});
