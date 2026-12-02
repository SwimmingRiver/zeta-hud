import { extractRoomId, isZetaFrame } from '../src/shared/room';

const UUID = '0b8f3c2e-1a2b-4c3d-8e9f-0123456789ab';

describe('extractRoomId', () => {
  it('대화방 URL에서 uuid를 뽑는다', () => {
    expect(extractRoomId(`https://zeta-ai.io/ko/rooms/${UUID}`)).toBe(UUID);
    expect(extractRoomId(`https://zeta-ai.io/ko/rooms/${UUID}?tab=1`)).toBe(UUID);
    expect(extractRoomId(`https://zeta-ai.io/ko/rooms/${UUID.toUpperCase()}`)).toBe(UUID);
  });

  it('대화방이 아니면 null', () => {
    expect(extractRoomId(undefined)).toBeNull();
    expect(extractRoomId('https://zeta-ai.io/ko')).toBeNull();
    expect(extractRoomId(`https://zeta-ai.io/ko/rooms/${UUID}extra`)).toBeNull();
    expect(extractRoomId(`https://evil.example/ko/rooms/${UUID}`)).toBeNull();
  });
});

describe('isZetaFrame', () => {
  it('host가 제타일 때만 true', () => {
    expect(isZetaFrame(`#run=${UUID}&host=https%3A%2F%2Fzeta-ai.io`)).toBe(true);
    expect(isZetaFrame(`#run=${UUID}&host=https%3A%2F%2Fother.example`)).toBe(false);
    expect(isZetaFrame('')).toBe(false);
  });
});
