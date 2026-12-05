import { isNearEnd } from '../src/content/scrollEnd';

describe('isNearEnd', () => {
  // 실제 제타 값 (2026-12-05): 맨 아래 top 0, 맨 위 top -96845, height 97469, view 624, column-reverse
  const zeta = { scrollHeight: 97469, clientHeight: 624, reversed: true };

  it('제타 맨 아래(scrollTop 0)는 끝이다', () => {
    expect(isNearEnd({ ...zeta, scrollTop: 0 })).toBe(true);
  });

  it('제타 맨 위(scrollTop 음수)는 끝이 아니다', () => {
    expect(isNearEnd({ ...zeta, scrollTop: -96845 })).toBe(false);
  });

  it('조금만 올린 정도(한 화면 이내)는 끝으로 본다', () => {
    expect(isNearEnd({ ...zeta, scrollTop: -300 })).toBe(true);
  });

  it('일반 방향 스크롤도 처리한다', () => {
    expect(isNearEnd({ scrollTop: 900, scrollHeight: 1500, clientHeight: 600, reversed: false })).toBe(true);
    expect(isNearEnd({ scrollTop: 0, scrollHeight: 5000, clientHeight: 600, reversed: false })).toBe(false);
  });
});
