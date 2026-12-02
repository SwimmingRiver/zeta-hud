import { addCard, removeCard, titleFromText, updateCard } from '../src/shared/cards';
import { emptyBoard } from '../src/shared/types';

describe('titleFromText', () => {
  it('첫 줄을 공백 정리해 20자로 자른다', () => {
    expect(titleFromText('  은빛   열쇠를\n주웠다')).toBe('은빛 열쇠를');
    expect(titleFromText('가'.repeat(30))).toBe(`${'가'.repeat(20)}…`);
  });
});

describe('cards', () => {
  const board = emptyBoard('r1');

  it('핀한 원문으로 카드를 만든다', () => {
    const next = addCard(board, { category: 'item', sourceText: '은빛 열쇠를 주웠다' }, 10, 'id1');
    expect(next.cards).toEqual([
      { id: 'id1', category: 'item', title: '은빛 열쇠를 주웠다', note: '', sourceText: '은빛 열쇠를 주웠다', createdAt: 10, updatedAt: 10 },
    ]);
    expect(board.cards).toEqual([]); // 원본 불변
  });

  it('원문이 너무 길면 자른다', () => {
    const next = addCard(board, { category: 'memo', sourceText: 'a'.repeat(2000) }, 0, 'x');
    expect(next.cards[0]!.sourceText!.length).toBe(500);
  });

  it('선택 없이 직접 추가하면 빈 제목', () => {
    const next = addCard(board, { category: 'goal' }, 0, 'x');
    expect(next.cards[0]).toMatchObject({ title: '', note: '' });
    expect(next.cards[0]).not.toHaveProperty('sourceText');
  });

  it('수정은 허용된 필드만 바꾸고 updatedAt을 갱신한다', () => {
    const b1 = addCard(board, { category: 'item', sourceText: '열쇠' }, 1, 'id1');
    const b2 = updateCard(b1, 'id1', { status: '사용함', note: '금고에 씀', id: 'hack' } as never, 5);
    expect(b2.cards[0]).toMatchObject({ id: 'id1', status: '사용함', note: '금고에 씀', createdAt: 1, updatedAt: 5 });
  });

  it('없는 카드 수정·삭제는 무시한다', () => {
    expect(updateCard(board, 'nope', { note: 'x' }, 1)).toBe(board);
    expect(removeCard(board, 'nope')).toBe(board);
  });

  it('삭제', () => {
    const b1 = addCard(board, { category: 'item' }, 1, 'id1');
    expect(removeCard(b1, 'id1').cards).toEqual([]);
  });
});
