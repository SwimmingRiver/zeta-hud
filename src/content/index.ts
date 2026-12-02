import type { ContentMessage } from '../shared/messages';
import { isZetaFrame } from '../shared/room';

// frame.pingpong.ai는 제타 외 서비스에서도 쓰일 수 있으므로 제타가 부모일 때만 동작한다.
if (isZetaFrame(location.hash)) {
  // Step 1 스모크 테스트용: 상태창 개수를 대략 센다. 실제 파서는 Step 3에서 교체.
  const countStatusWindows = () =>
    Array.from(document.querySelectorAll('span.font-bold')).filter((el) => el.textContent?.includes('날짜')).length;

  const report = () => {
    const msg: ContentMessage = { type: 'content-ready', statusWindowCount: countStatusWindows() };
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
