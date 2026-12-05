import type { StatusSnapshot } from './types';

/**
 * 저장된 이력(stored)과 현재 화면의 펼친 상태창 목록(visible, DOM 순서)을 합친다.
 *
 * 메시지 ID가 없으므로 해시 시퀀스의 최단 공통 초수열(SCS)로 두 순서를 모두 보존한다.
 * - 지연 로딩으로 화면 앞쪽에 과거 상태창이 붙어도, 겹치는 부분이 기준점이 되어 앞에 삽입된다.
 *   → "마지막에 감지한 것 = 최신"으로 처리할 때 생기는 회귀를 막는다.
 * - 길이가 같은 후보가 여럿이면 atEnd에 따라 정한다.
 *   - atEnd(화면에 대화 끝이 있음): stored 먼저 → 겹치는 게 없는 화면은 새 턴으로 보고 뒤에 붙는다.
 *   - 아니면(위로 올라가 있음): visible 먼저 → 예전 턴으로 보고 앞에 넣는다.
 *     제타는 위로 많이 올리면 최신 메시지를 DOM에서 지워서, 화면에 예전 상태창만 남는다.
 * - 접혀서 화면에서 빠진 턴은 stored에 남는다.
 *
 * 반드시 "현재 화면 전체"를 visible로 넘겨야 한다(변경분만 넘기면 기준점이 없어 순서가 틀어진다).
 */
export function mergeTimeline(
  stored: StatusSnapshot[],
  visible: StatusSnapshot[],
  now: number,
  atEnd = true,
): StatusSnapshot[] {
  const n = stored.length;
  const m = visible.length;
  // scs[i][j] = stored[i:]와 visible[j:]의 SCS 길이
  const scs: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n; i >= 0; i--) {
    for (let j = m; j >= 0; j--) {
      if (i === n) scs[i]![j] = m - j;
      else if (j === m) scs[i]![j] = n - i;
      else if (stored[i]!.hash === visible[j]!.hash) scs[i]![j] = 1 + scs[i + 1]![j + 1]!;
      else scs[i]![j] = 1 + Math.min(scs[i + 1]![j]!, scs[i]![j + 1]!);
    }
  }

  const out: StatusSnapshot[] = [];
  const fresh = (s: StatusSnapshot) => ({ ...s, capturedAt: now });
  // 동률이면 atEnd일 때 stored 먼저, 아니면 visible 먼저
  const takeStored = (ifStored: number, ifVisible: number) => (atEnd ? ifStored <= ifVisible : ifStored < ifVisible);
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && stored[i]!.hash === visible[j]!.hash) {
      out.push(stored[i]!); // 기존 기록 유지 (capturedAt 보존)
      i++;
      j++;
    } else if (j === m || (i < n && takeStored(scs[i + 1]![j]!, scs[i]![j + 1]!))) {
      out.push(stored[i++]!);
    } else {
      out.push(fresh(visible[j++]!));
    }
  }
  return out;
}
