import { useEffect, useState } from 'react';
import { Cards } from './Cards';
import { useActiveBoard, useSettings } from './hooks';
import { StatusBoard } from './StatusBoard';

export function App() {
  const { conn, board } = useActiveBoard();
  const [settings, updateSettings] = useSettings();
  const snapshots = board?.snapshots ?? [];
  const last = snapshots.length - 1;

  // null = 항상 최신 턴을 따라감. 숫자 = 타임라인에서 고른 과거 턴.
  const [picked, setPicked] = useState<number | null>(null);
  useEffect(() => setPicked(null), [conn?.roomId]);
  const index = picked === null ? last : Math.min(picked, last);
  const go = (i: number) => setPicked(i >= last ? null : Math.max(0, i));

  if (!conn?.roomId) {
    return (
      <main className="empty">
        <p>제타 대화방을 열면 상태 보드가 여기에 나타납니다.</p>
      </main>
    );
  }

  if (!conn.frameConnected) {
    return (
      <main className="empty">
        <p>채팅 화면과 연결하는 중입니다. 계속 이 메시지가 보이면 제타 탭을 새로고침해 주세요.</p>
      </main>
    );
  }

  return (
    <main>
      <label className="toggle">
        <input
          type="checkbox"
          checked={settings.hideStatusInChat}
          onChange={(e) => updateSettings({ hideStatusInChat: e.target.checked })}
        />
        <span>
          대화창에서 상태창 숨기기
          <small>패널에 반영된 상태창만 숨겨요. 접힌 상태창은 그대로 보여요.</small>
        </span>
      </label>

      {conn.latestIsCollapsed && (
        <p className="notice">최신 상태창이 접혀 있어 읽지 못했어요. 대화창에서 펼치면 바로 반영됩니다.</p>
      )}

      {snapshots.length === 0 ? (
        <p className="empty">
          아직 읽은 상태창이 없어요.
          <br />
          상태 보드는 <strong>상태창 옵션을 켜야</strong> 채워져요. 상태창이 없는 플롯에서는 📌 수동 핀만 쓸 수 있어요.
          <br />
          접힌 상태창은 한 번 펼쳐 주세요.
        </p>
      ) : (
        <>
          <nav className="timeline">
            <button onClick={() => go(index - 1)} disabled={index === 0} aria-label="이전 턴">
              ◀
            </button>
            <span>
              {picked === null ? '최신' : `${index + 1}번째`} · {index + 1}/{snapshots.length}턴
            </span>
            <button onClick={() => go(index + 1)} disabled={index === last} aria-label="다음 턴">
              ▶
            </button>
            {picked !== null && <button onClick={() => setPicked(null)}>최신으로</button>}
          </nav>
          <StatusBoard snapshot={snapshots[index]!} prev={snapshots[index - 1]} />
        </>
      )}

      <Cards roomId={conn.roomId} cards={board?.cards ?? []} />
    </main>
  );
}
