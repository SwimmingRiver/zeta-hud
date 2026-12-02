# 결정 기록

## Step 1. 스캐폴드 (2026-12-02)

- **결정: 빌드 두 번 (Vite 멀티 엔트리 + content script IIFE)**
  - MV3 정적 `content_scripts`는 ES module을 쓸 수 없다. side panel·service worker는 Vite 멀티 엔트리로, content script는 `vite.content.config.ts`에서 IIFE 단일 파일로 따로 빌드한다.
  - 버린 대안: CRXJS 같은 번들러 플러그인. 빌드 과정이 숨겨져 문제를 찾기 어렵고, 지금 규모에서는 설정 두 개로 충분하다.
- **결정: 대화 키는 service worker에서 `sender.tab.url`로 정함**
  - content script는 cross-origin iframe(`frame.pingpong.ai`) 안에서 돌기 때문에 top URL(`/rooms/<uuid>`)을 모른다.
  - SPA 내 이동에 대비해 `tabs.onUpdated`의 URL 변경도 반영한다.
- **결정: iframe 해시는 `host`만 읽음**
  - 해시와 iframe src에 토큰이 들어 있을 수 있어서 `host` 비교 외에는 읽지도, 로그를 남기지도 않는다.
- **결정: 탭별 연결 상태는 `chrome.storage.session`에 저장**
  - 브라우저를 닫으면 사라지는 휘발성 정보다. 대화 보드(영구)는 Step 3부터 `chrome.storage.local`에 둔다.

### 확인 결과
- `frame.pingpong.ai` iframe에 `all_frames: true`로 content script가 주입되는 것을 실제 제타 대화방에서 확인함. service worker가 `sender.tab.url`로 대화방 uuid를 얻어 사이드 패널에 표시됨.
