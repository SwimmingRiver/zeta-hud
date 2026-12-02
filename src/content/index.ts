import type { ContentMessage } from '../shared/messages';
import { isZetaFrame } from '../shared/room';
import { findStatusWindows, parseStatusWindow } from './statusParser';

// frame.pingpong.ai는 제타 외 서비스에서도 쓰일 수 있으므로 제타가 부모일 때만 동작한다.
if (isZetaFrame(location.hash)) {
  let lastSignature = '';

  const collect = () => {
    const results = findStatusWindows(document.body).map(parseStatusWindow);
    const visible = results.flatMap((r) => (r.kind === 'expanded' ? [r.snapshot] : []));
    const msg: ContentMessage = {
      type: 'status',
      visible,
      collapsedCount: results.length - visible.length,
      latestIsCollapsed: results.at(-1)?.kind === 'collapsed',
    };
    // 스트리밍 중에는 변이가 많으므로 결과가 바뀐 경우에만 보낸다.
    const signature = JSON.stringify([visible.map((s) => s.hash), msg.collapsedCount, msg.latestIsCollapsed]);
    if (signature === lastSignature) return;
    lastSignature = signature;
    chrome.runtime.sendMessage(msg).catch(() => {
      // 확장 프로그램이 다시 로드되면 이전 content script의 연결이 끊긴다. 무시.
    });
  };

  // 진입 시 백필: 이미 화면에 있는 상태창을 바로 수집한다.
  collect();
  // 상태창은 응답이 끝난 뒤 붙으므로 짧은 디바운스면 충분하다. 지연 로딩도 같은 경로로 들어온다.
  let timer: number | undefined;
  new MutationObserver(() => {
    clearTimeout(timer);
    timer = window.setTimeout(collect, 300);
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
}
