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

## Step 2–3a. 상태창 파서 (2026-12-02)

- **결정: Tailwind 클래스 대신 구조로 판별**
  - 필드 = "span 두 개(라벨·값) + 사이에 공백만" 구조. 인물 이름 = 필드 밖의 자식 없는 span. 상태창 루트 = 셰브론(svg) button을 직접 자식으로 가진 조상.
  - 접힘 판별 = 필드가 셰브론 button 안에 있음(접히면 button이 내용 전체를 감쌈). `line-clamp-1`이나 `...` 텍스트에 기대지 않는다.
  - 상태창으로 인정하려면 알려진 라벨(날짜·시간·장소·컨디션·관계성·소지품)이 하나 이상 있어야 한다. 일반 메시지를 오인하지 않기 위해서다. 한계: 크리에이터가 라벨을 모두 바꾼 플롯은 감지하지 못한다([미확인] 라벨이 플롯마다 같은지).
- **결정: 해시는 FNV-1a 32bit (동기)**. `crypto.subtle`은 비동기라 수집기 로직이 복잡해진다. 한 대화 안에서 중복을 거르는 용도라 충돌은 무시할 수 있다.
- **AI 코드 수정 사례: 값 안의 중첩 span을 인물 이름으로 오인**
  - 처음 구현은 "필드 밖의 자식 없는 span = 이름" 판정에서 부모 하나만 확인했다. 값 span 안에 `<span>`이 한 겹 더 있으면 그 span의 부모가 필드가 아니라서 이름으로 잡혔다.
  - 발견: 테스트는 통과했지만 코드를 검토하다가 "부모만 본다"는 가정이 깨지는 경우를 떠올렸다. 실패하는 테스트로 먼저 재현했다.
  - 수정: 필드를 읽으면 그 하위 트리 전체를 건너뛴다(`lastField.contains(el)`).
