import { mergeTimeline } from '../src/shared/timeline';
import type { StatusSnapshot } from '../src/shared/types';

const snap = (hash: string, capturedAt = 0): StatusSnapshot => ({ hash, scene: [], characters: [], capturedAt });
const hashes = (list: StatusSnapshot[]) => list.map((s) => s.hash);

describe('mergeTimeline', () => {
  it('처음 보는 대화: 화면 순서 그대로 저장', () => {
    expect(hashes(mergeTimeline([], [snap('a'), snap('b')], 1))).toEqual(['a', 'b']);
  });

  it('새 턴이 생기면 뒤에 붙는다', () => {
    expect(hashes(mergeTimeline([snap('a'), snap('b')], [snap('a'), snap('b'), snap('c')], 1))).toEqual(['a', 'b', 'c']);
  });

  it('회귀 방지: 위로 스크롤해 예전 상태창이 나중에 로드돼도 최신은 그대로다', () => {
    const stored = [snap('c'), snap('d')];
    const visible = [snap('a'), snap('b'), snap('c'), snap('d')]; // a, b가 지연 로딩으로 앞에 붙음
    const merged = mergeTimeline(stored, visible, 1);
    expect(hashes(merged)).toEqual(['a', 'b', 'c', 'd']);
    expect(merged.at(-1)!.hash).toBe('d');
  });

  it('새로고침 후 화면이 이력의 뒷부분만 보여줘도 이력을 유지한다', () => {
    const stored = [snap('a'), snap('b'), snap('c')];
    expect(hashes(mergeTimeline(stored, [snap('c'), snap('d')], 1))).toEqual(['a', 'b', 'c', 'd']);
  });

  it('겹치는 게 없으면 새 턴으로 보고 뒤에 붙인다', () => {
    expect(hashes(mergeTimeline([snap('a'), snap('b')], [snap('x')], 1))).toEqual(['a', 'b', 'x']);
  });

  it('유저가 접어서 화면에서 사라진 턴도 이력에서 지우지 않는다', () => {
    expect(hashes(mergeTimeline([snap('a'), snap('b'), snap('c')], [snap('a'), snap('c')], 1))).toEqual(['a', 'b', 'c']);
  });

  it('연속 턴의 내용이 같아도 별개 턴으로 유지한다', () => {
    expect(hashes(mergeTimeline([snap('a')], [snap('a'), snap('a')], 1))).toEqual(['a', 'a']);
    expect(hashes(mergeTimeline([snap('a'), snap('a')], [snap('a'), snap('a')], 1))).toEqual(['a', 'a']);
  });

  it('상태가 예전 값으로 돌아간 새 턴은 뒤에 붙는다', () => {
    expect(hashes(mergeTimeline([snap('a'), snap('b')], [snap('b'), snap('a')], 1))).toEqual(['a', 'b', 'a']);
  });

  it('기존 스냅샷의 capturedAt은 보존하고, 새 스냅샷에만 now를 넣는다', () => {
    const merged = mergeTimeline([snap('a', 5)], [snap('a', 0), snap('b', 0)], 9);
    expect(merged.map((s) => s.capturedAt)).toEqual([5, 9]);
  });

  it('회귀 방지: 맨 아래가 아닐 때 겹치는 게 없으면 예전 턴으로 보고 앞에 넣는다 (제타는 위로 올리면 최신 메시지를 DOM에서 지움)', () => {
    const stored = [snap('c'), snap('d')];
    const merged = mergeTimeline(stored, [snap('a'), snap('b')], 1, false);
    expect(hashes(merged)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('맨 아래가 아닐 때 이력 중간의 빈 턴은 기준점 뒤, 이후 기록 앞에 들어간다', () => {
    const stored = [snap('a'), snap('b'), snap('e'), snap('f')];
    const merged = mergeTimeline(stored, [snap('b'), snap('c'), snap('d')], 1, false);
    expect(hashes(merged)).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
  });

  it('맨 아래가 아니어도 이미 아는 턴만 보이면 그대로다', () => {
    const stored = [snap('a'), snap('b'), snap('c')];
    expect(hashes(mergeTimeline(stored, [snap('a'), snap('b')], 1, false))).toEqual(['a', 'b', 'c']);
  });

  it('같은 입력을 반복 병합해도 변하지 않는다 (옵저버가 여러 번 불려도 안전)', () => {
    const once = mergeTimeline([snap('a')], [snap('a'), snap('b')], 1);
    expect(hashes(mergeTimeline(once, [snap('a'), snap('b')], 2))).toEqual(['a', 'b']);
  });
});
