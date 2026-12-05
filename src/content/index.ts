import type { ContentMessage } from '../shared/messages';
import { isZetaFrame } from '../shared/room';
import { loadSettings, SETTINGS_KEY, type Settings } from '../shared/settings';
import { markCaptured, setHideCaptured } from './hideStatus';
import { installAltSelect } from './altSelect';
import { setupPinPopup } from './pinPopup';
import { isAtConversationEnd } from './scrollEnd';
import { findStatusWindows, parseStatusWindow } from './statusParser';

// frame.pingpong.ai는 제타 외 서비스에서도 쓰일 수 있으므로 제타가 부모일 때만 동작한다.
if (isZetaFrame(location.hash)) {
  let lastSignature = '';

  const collect = () => {
    const wins = findStatusWindows(document.body);
    const results = wins.map(parseStatusWindow);
    wins.forEach((win, i) => markCaptured(win, results[i]!));
    const visible = results.flatMap((r) => (r.kind === 'expanded' ? [r.snapshot] : []));
    const atEnd = isAtConversationEnd(wins[0]);
    const msg: ContentMessage = {
      type: 'status',
      visible,
      collapsedCount: results.length - visible.length,
      // 위로 올라가 있으면 DOM의 마지막 상태창은 최신이 아니다
      latestIsCollapsed: atEnd && results.at(-1)?.kind === 'collapsed',
      atEnd,
    };
    // 스트리밍 중에는 변이가 많으므로 결과가 바뀐 경우에만 보낸다.
    const signature = JSON.stringify([visible.map((s) => s.hash), msg.collapsedCount, msg.latestIsCollapsed, atEnd]);
    if (signature === lastSignature) return;
    lastSignature = signature;
    chrome.runtime.sendMessage(msg).catch(() => {
      // 확장 프로그램이 다시 로드되면 이전 content script의 연결이 끊긴다. 무시.
    });
  };

  // 숨기기 옵션: 새로 붙은 상태창은 디바운스를 기다리지 않고 바로 표시해 깜빡임을 막는다.
  const markAdded = (mutations: MutationRecord[]) => {
    for (const m of mutations) {
      for (const node of m.addedNodes) {
        if (!(node instanceof Element)) continue; // 스트리밍 텍스트 노드는 건너뜀
        for (const win of findStatusWindows(node.parentElement ?? node)) markCaptured(win, parseStatusWindow(win));
      }
    }
  };

  const applySettings = (s: Settings) => setHideCaptured(document, s.hideStatusInChat);
  void loadSettings().then(applySettings);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && SETTINGS_KEY in changes) void loadSettings().then(applySettings);
  });

  setupPinPopup();
  installAltSelect(window);

  // 진입 시 백필: 이미 화면에 있는 상태창을 바로 수집한다.
  collect();
  // 상태창은 응답이 끝난 뒤 붙으므로 짧은 디바운스면 충분하다. 지연 로딩도 같은 경로로 들어온다.
  let timer: number | undefined;
  new MutationObserver((mutations) => {
    markAdded(mutations);
    clearTimeout(timer);
    timer = window.setTimeout(collect, 300);
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
}
