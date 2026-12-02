import { useState } from 'react';
import { CATEGORIES, CATEGORY_LABELS, type CardPatch } from '../shared/cards';
import type { PanelMessage } from '../shared/messages';
import type { Category, StateCard } from '../shared/types';

const ALT_KEY = navigator.platform.toLowerCase().includes('mac') ? 'Option' : 'Alt';

const send = (msg: PanelMessage) => void chrome.runtime.sendMessage(msg);

/** 입력 중에는 로컬 상태만 바꾸고, 포커스를 잃을 때 저장한다(타이핑마다 storage 쓰기 방지). */
function EditableText(props: {
  value: string;
  placeholder: string;
  multiline?: boolean;
  className?: string;
  onSave: (v: string) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const shared = {
    value: draft ?? props.value,
    placeholder: props.placeholder,
    className: props.className,
    onChange: (e: { target: { value: string } }) => setDraft(e.target.value),
    onBlur: () => {
      if (draft !== null && draft !== props.value) props.onSave(draft);
      setDraft(null);
    },
  };
  return props.multiline ? <textarea rows={2} {...shared} /> : <input {...shared} />;
}

function Card({ roomId, card }: { roomId: string; card: StateCard }) {
  const update = (patch: CardPatch) => send({ type: 'card-update', roomId, id: card.id, patch });
  return (
    <article className="pin">
      <div className="pin-head">
        <EditableText className="pin-title" value={card.title} placeholder="제목" onSave={(title) => update({ title })} />
        <EditableText className="pin-status" value={card.status ?? ''} placeholder="상태" onSave={(status) => update({ status })} />
        <button className="icon" title="삭제" aria-label="카드 삭제" onClick={() => send({ type: 'card-remove', roomId, id: card.id })}>
          ✕
        </button>
      </div>
      <EditableText multiline value={card.note} placeholder="메모 (예: 금고 열쇠일지도)" onSave={(note) => update({ note })} />
      {card.sourceText && <blockquote title="핀한 원문">{card.sourceText}</blockquote>}
      <select value={card.category} onChange={(e) => update({ category: e.target.value as Category })} aria-label="카테고리">
        {CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {CATEGORY_LABELS[c]}
          </option>
        ))}
      </select>
    </article>
  );
}

export function Cards({ roomId, cards }: { roomId: string; cards: StateCard[] }) {
  return (
    <section className="cards">
      <h2 className="section-title">내 카드</h2>
      <p className="empty">
        채팅에서 문장을 드래그하면 📌 버튼으로 카드를 만들 수 있어요. 최근 메시지는 <kbd>{ALT_KEY}</kbd>를 누른 채
        드래그하세요.
      </p>
      {CATEGORIES.map((cat) => {
        const list = cards.filter((c) => c.category === cat);
        if (!list.length) return null;
        return (
          <div key={cat} className="group">
            <h3>{CATEGORY_LABELS[cat]}</h3>
            {list.map((c) => (
              <Card key={c.id} roomId={roomId} card={c} />
            ))}
          </div>
        );
      })}
      <div className="add-row">
        {(['goal', 'memo'] as const).map((cat) => (
          <button key={cat} onClick={() => send({ type: 'card-add', roomId, card: { category: cat } })}>
            + {CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>
    </section>
  );
}
