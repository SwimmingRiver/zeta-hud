const ROOM_RE = /^https:\/\/zeta-ai\.io\/[a-z]{2}(?:-[A-Za-z]+)?\/rooms\/([0-9a-f-]{36})(?:[/?#]|$)/i;

/** top 프레임 URL에서 대화방 uuid를 뽑는다. 대화방이 아니면 null. */
export function extractRoomId(url: string | undefined): string | null {
  if (!url) return null;
  return ROOM_RE.exec(url)?.[1]?.toLowerCase() ?? null;
}

/**
 * iframe 해시(`#run=...&host=...`)의 host가 제타인지 본다.
 * 해시에는 토큰 등 민감한 값이 있을 수 있으므로 host 외에는 읽지도 반환하지도 않는다.
 */
export function isZetaFrame(hash: string): boolean {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  return params.get('host') === 'https://zeta-ai.io';
}
