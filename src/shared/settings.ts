export interface Settings {
  hideStatusInChat: boolean; // 대화창 속 (이미 읽은) 상태창 숨기기
}

export const SETTINGS_KEY = 'settings';
export const defaultSettings: Settings = { hideStatusInChat: false };

export async function loadSettings(): Promise<Settings> {
  const stored = (await chrome.storage.local.get(SETTINGS_KEY))[SETTINGS_KEY] as Partial<Settings> | undefined;
  return { ...defaultSettings, ...stored };
}
