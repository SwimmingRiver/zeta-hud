import { useEffect, useState } from 'react';
import { tabKey, type TabConnection } from '../shared/messages';

function useActiveTabConnection() {
  const [tabId, setTabId] = useState<number | null>(null);
  const [conn, setConn] = useState<TabConnection | null>(null);

  useEffect(() => {
    const refreshTab = () =>
      chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => setTabId(tab?.id ?? null));
    void refreshTab();
    chrome.tabs.onActivated.addListener(refreshTab);
    return () => chrome.tabs.onActivated.removeListener(refreshTab);
  }, []);

  useEffect(() => {
    if (tabId === null) return;
    const key = tabKey(tabId);
    void chrome.storage.session.get(key).then((r) => setConn((r[key] as TabConnection) ?? null));
    const onChange = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === 'session' && key in changes) setConn((changes[key]?.newValue as TabConnection) ?? null);
    };
    chrome.storage.onChanged.addListener(onChange);
    return () => chrome.storage.onChanged.removeListener(onChange);
  }, [tabId]);

  return conn;
}

export function App() {
  const conn = useActiveTabConnection();

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: 12, fontSize: 14 }}>
      <h1 style={{ fontSize: 16, margin: '0 0 12px' }}>HUD for zeta</h1>
      {!conn?.roomId ? (
        <p>제타 대화방을 열면 상태 보드가 여기에 나타납니다.</p>
      ) : (
        <dl>
          <dt>대화방</dt>
          <dd>{conn.roomId}</dd>
          <dt>채팅 프레임 연결</dt>
          <dd>{conn.frameConnected ? '연결됨' : '대기 중 (새로고침해 보세요)'}</dd>
          <dt>감지한 상태창</dt>
          <dd>
            펼침 {conn.expandedCount}개 · 접힘 {conn.collapsedCount}개
          </dd>
          <dt>최신 상태창 인물</dt>
          <dd>{conn.latestCharacters.length ? conn.latestCharacters.join(', ') : '없음'}</dd>
        </dl>
      )}
    </main>
  );
}
