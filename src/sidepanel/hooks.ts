import { useEffect, useState } from 'react';
import { tabKey, type TabConnection } from '../shared/messages';
import { defaultSettings, SETTINGS_KEY, type Settings } from '../shared/settings';
import { boardKey, type StoryBoard } from '../shared/types';

/** chrome.storage 한 키를 구독한다. */
function useStorageValue<T>(area: 'local' | 'session', key: string | null): T | null {
  const [value, setValue] = useState<T | null>(null);
  useEffect(() => {
    setValue(null);
    if (!key) return;
    let alive = true;
    void chrome.storage[area].get(key).then((r) => alive && setValue((r[key] as T) ?? null));
    const onChange = (changes: Record<string, chrome.storage.StorageChange>, changedArea: string) => {
      if (changedArea === area && key in changes) setValue((changes[key]?.newValue as T) ?? null);
    };
    chrome.storage.onChanged.addListener(onChange);
    return () => {
      alive = false;
      chrome.storage.onChanged.removeListener(onChange);
    };
  }, [area, key]);
  return value;
}

export function useSettings(): [Settings, (patch: Partial<Settings>) => void] {
  const stored = useStorageValue<Partial<Settings>>('local', SETTINGS_KEY);
  const settings = { ...defaultSettings, ...stored };
  const update = (patch: Partial<Settings>) =>
    void chrome.storage.local.set({ [SETTINGS_KEY]: { ...settings, ...patch } });
  return [settings, update];
}

function useActiveTabId(): number | null {
  const [tabId, setTabId] = useState<number | null>(null);
  useEffect(() => {
    const refresh = () =>
      void chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => setTabId(tab?.id ?? null));
    refresh();
    chrome.tabs.onActivated.addListener(refresh);
    return () => chrome.tabs.onActivated.removeListener(refresh);
  }, []);
  return tabId;
}

export function useActiveBoard() {
  const tabId = useActiveTabId();
  const conn = useStorageValue<TabConnection>('session', tabId === null ? null : tabKey(tabId));
  const board = useStorageValue<StoryBoard>('local', conn?.roomId ? boardKey(conn.roomId) : null);
  return { conn, board };
}
