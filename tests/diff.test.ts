import { diffSnapshots, splitItems } from '../src/shared/diff';
import type { StatusSnapshot } from '../src/shared/types';

const base: StatusSnapshot = {
  hash: 'x',
  capturedAt: 0,
  scene: [
    { label: '시간', value: '09:10 AM' },
    { label: '장소', value: '창고 2층' },
  ],
  characters: [
    {
      name: '레온',
      fields: [
        { label: '컨디션', value: '왼팔 부상' },
        { label: '소지품', value: '단검, 은빛 열쇠' },
      ],
    },
  ],
};

const clone = (s: StatusSnapshot): StatusSnapshot => structuredClone(s);

describe('splitItems', () => {
  it('쉼표로 나누되 괄호 안 쉼표는 나누지 않는다', () => {
    expect(splitItems('HK416 돌격소총(탄창 1개, 개머리판 파손), 도끼')).toEqual(['HK416 돌격소총(탄창 1개, 개머리판 파손)', '도끼']);
  });
  it('없음은 빈 목록', () => {
    expect(splitItems('없음')).toEqual([]);
    expect(splitItems('없음 (손 묶임)')).toEqual([]);
  });
});

describe('diffSnapshots', () => {
  it('이전 스냅샷이 없으면 변경 없음', () => {
    const d = diffSnapshots(undefined, base);
    expect(d.scene).toEqual({});
    expect(d.characters['레온']!.isNew).toBe(false);
  });

  it('장면 값이 바뀌면 이전 값을 알려준다', () => {
    const next = clone(base);
    next.scene[0]!.value = '09:15 AM';
    expect(diffSnapshots(base, next).scene).toEqual({ 시간: { prev: '09:10 AM' } });
  });

  it('인물 필드 변경과 소지품 획득/소실', () => {
    const next = clone(base);
    next.characters[0]!.fields[0]!.value = '회복 중';
    next.characters[0]!.fields[1]!.value = '단검, 횃불';
    const d = diffSnapshots(base, next).characters['레온']!;
    expect(d.fields['컨디션']).toEqual({ prev: '왼팔 부상' });
    expect(d.items).toEqual({ gained: ['횃불'], lost: ['은빛 열쇠'] });
  });

  it('새로 등장한 인물과 퇴장한 인물', () => {
    const next = clone(base);
    next.characters = [{ name: '미라', fields: [] }];
    const d = diffSnapshots(base, next);
    expect(d.characters['미라']!.isNew).toBe(true);
    expect(d.departed).toEqual(['레온']);
  });
});
