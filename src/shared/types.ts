export interface StatusField {
  label: string; // 이모지 제거한 라벨. 모르는 라벨도 그대로
  value: string;
}

export interface StatusCharacter {
  name: string;
  fields: StatusField[];
}

export interface StatusSnapshot {
  hash: string; // 장면+인물 필드 정규화 후 해시 (중복 제거용)
  scene: StatusField[];
  characters: StatusCharacter[];
  capturedAt: number;
}
