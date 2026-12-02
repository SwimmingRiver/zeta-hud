import type { ContentMessage } from '../shared/messages';
import { isZetaFrame } from '../shared/room';
import { findStatusWindows, parseStatusWindow } from './statusParser';

// frame.pingpong.ai는 제타 외 서비스에서도 쓰일 수 있으므로 제타가 부모일 때만 동작한다.
if (isZetaFrame(location.hash)) {
  // 임시 스모크 리포트: 수집기·저장(Step 3b)이 들어오면 스냅샷 전송으로 교체한다.
  const report = () => {
    const results = findStatusWindows(document.body).map(parseStatusWindow);
    const expanded = results.flatMap((r) => (r.kind === 'expanded' ? [r.snapshot] : []));
    const msg: ContentMessage = {
      type: 'content-ready',
      expandedCount: expanded.length,
      collapsedCount: results.length - expanded.length,
      latestCharacters: expanded.at(-1)?.characters.map((c) => c.name) ?? [],
    };
    chrome.runtime.sendMessage(msg).catch(() => {
      // 확장 프로그램이 다시 로드되면 이전 content script의 연결이 끊긴다. 무시.
    });
  };

  report();
  let timer: number | undefined;
  new MutationObserver(() => {
    clearTimeout(timer);
    timer = window.setTimeout(report, 300);
  }).observe(document.body, { childList: true, subtree: true });
}
