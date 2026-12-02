import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { findStatusWindows, parseStatusWindow, stripEmoji } from '../src/content/statusParser';

const fixture = (name: string) => readFileSync(resolve(import.meta.dirname, 'fixtures', name), 'utf-8');

function mount(html: string): HTMLElement {
  const host = document.createElement('div');
  host.innerHTML = html;
  document.body.replaceChildren(host);
  return host;
}

describe('stripEmoji', () => {
  it('이모지·이체자 선택자·ZWJ를 지우고 라벨만 남긴다', () => {
    expect(stripEmoji('📅 날짜')).toBe('날짜');
    expect(stripEmoji('❤️‍🩹 컨디션')).toBe('컨디션');
    expect(stripEmoji('❤‍🩹 컨디션')).toBe('컨디션'); // FE0F 없는 변형
    expect(stripEmoji('🎒 소지품')).toBe('소지품');
  });
});

describe('parseStatusWindow', () => {
  it('펼친 상태창: 장면 정보와 인물 블록을 읽는다', () => {
    const root = mount(fixture('status-expanded.html'));
    const [win] = findStatusWindows(root);
    const result = parseStatusWindow(win!);

    expect(result.kind).toBe('expanded');
    if (result.kind !== 'expanded') return;
    expect(result.snapshot.scene).toEqual([
      { label: '날짜', value: '2040년 07월 01일 (일)' },
      { label: '시간', value: '09:10 AM' },
      { label: '장소', value: '항구 도시 북쪽 창고 2층' },
    ]);
    expect(result.snapshot.characters).toEqual([
      {
        name: '레온',
        fields: [
          { label: '컨디션', value: '왼팔 부상, 움직일 수 있음' },
          { label: '관계성', value: '주인공을 경계하는 중' },
          { label: '소지품', value: '단검, 은빛 열쇠' },
        ],
      },
      {
        name: '미라',
        fields: [
          { label: '컨디션', value: '지쳤지만 안정된 상태' },
          { label: '관계성', value: '주인공을 믿기 시작함' },
          { label: '소지품', value: '없음 (손 묶임)' },
        ],
      },
    ]);
    expect(result.snapshot.hash).toMatch(/^[0-9a-f]{8}$/);
  });

  it('접힌 상태창은 읽지 않는다 (날짜 끝의 "..."를 변경으로 오인하지 않도록)', () => {
    const root = mount(fixture('status-collapsed.html'));
    const [win] = findStatusWindows(root);
    expect(parseStatusWindow(win!)).toEqual({ kind: 'collapsed' });
  });

  it('모르는 라벨도 그대로 보존한다', () => {
    const html = fixture('status-expanded.html').replace('🎒 소지품</span>&nbsp;&nbsp;<span class="text-white/70">단검', '💰 소지금</span>&nbsp;&nbsp;<span class="text-white/70">단검');
    const [win] = findStatusWindows(mount(html));
    const result = parseStatusWindow(win!);
    if (result.kind !== 'expanded') throw new Error('expanded 여야 함');
    expect(result.snapshot.characters[0]!.fields[2]).toEqual({ label: '소지금', value: '단검, 은빛 열쇠' });
  });

  it('값 안에 중첩된 span이 있어도 인물 이름으로 오인하지 않는다', () => {
    const html = fixture('status-expanded.html').replace(
      '<span class="text-white/70">단검, 은빛 열쇠</span>',
      '<span class="text-white/70">단검, <span class="font-bold">은빛 열쇠</span></span>',
    );
    const result = parseStatusWindow(findStatusWindows(mount(html))[0]!);
    if (result.kind !== 'expanded') throw new Error('expanded 여야 함');
    expect(result.snapshot.characters.map((c) => c.name)).toEqual(['레온', '미라']);
    expect(result.snapshot.characters[0]!.fields[2]!.value).toBe('단검, 은빛 열쇠');
  });

  it('같은 내용이면 같은 해시, 값이 바뀌면 다른 해시', () => {
    const a = parseStatusWindow(findStatusWindows(mount(fixture('status-expanded.html')))[0]!);
    const b = parseStatusWindow(findStatusWindows(mount(fixture('status-expanded.html')))[0]!);
    const c = parseStatusWindow(
      findStatusWindows(mount(fixture('status-expanded.html').replace('09:10 AM', '09:15 AM')))[0]!,
    );
    if (a.kind !== 'expanded' || b.kind !== 'expanded' || c.kind !== 'expanded') throw new Error();
    expect(a.snapshot.hash).toBe(b.snapshot.hash);
    expect(a.snapshot.hash).not.toBe(c.snapshot.hash);
  });
});

describe('findStatusWindows', () => {
  it('펼침·접힘이 섞여 있어도 상태창 단위로 DOM 순서대로 찾는다', () => {
    const root = mount(
      `<p>지문</p>${fixture('status-collapsed.html')}<p>대사</p>${fixture('status-expanded.html')}`,
    );
    const wins = findStatusWindows(root);
    expect(wins).toHaveLength(2);
    expect(parseStatusWindow(wins[0]!).kind).toBe('collapsed');
    expect(parseStatusWindow(wins[1]!).kind).toBe('expanded');
  });

  it('상태창이 아닌 일반 메시지는 무시한다', () => {
    const root = mount('<div><span><b>레온</b> 안녕</span><span>날짜가 바뀌었다</span></div>');
    expect(findStatusWindows(root)).toEqual([]);
  });
});
