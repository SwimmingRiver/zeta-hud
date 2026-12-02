import { diffSnapshots, ITEMS_LABEL, splitItems, type FieldChange, type SnapshotDiff } from '../shared/diff';
import type { StatusField, StatusSnapshot } from '../shared/types';

function Field({ field, change }: { field: StatusField; change?: FieldChange }) {
  return (
    <div className={change ? 'field changed' : 'field'}>
      <span className="label">{field.label}</span>
      <span className="value">{field.value}</span>
      {change && change.prev && <span className="prev">이전: {change.prev}</span>}
    </div>
  );
}

function Items({ field, diff }: { field: StatusField; diff?: { gained: string[]; lost: string[] } }) {
  const items = splitItems(field.value);
  return (
    <div className={diff ? 'field changed' : 'field'}>
      <span className="label">{field.label}</span>
      <span className="items">
        {items.length === 0 && <span className="value">{field.value}</span>}
        {items.map((item) => (
          <span key={item} className={diff?.gained.includes(item) ? 'chip gained' : 'chip'}>
            {diff?.gained.includes(item) && '+ '}
            {item}
          </span>
        ))}
        {diff?.lost.map((item) => (
          <span key={`lost-${item}`} className="chip lost" title="이번 턴에 사라짐">
            {item}
          </span>
        ))}
      </span>
    </div>
  );
}

export function StatusBoard({ snapshot, prev }: { snapshot: StatusSnapshot; prev?: StatusSnapshot }) {
  const diff: SnapshotDiff = diffSnapshots(prev, snapshot);

  return (
    <>
      <section className="scene">
        {snapshot.scene.map((f) => (
          <Field key={f.label} field={f} change={diff.scene[f.label]} />
        ))}
      </section>

      {snapshot.characters.map((c) => {
        const cd = diff.characters[c.name];
        return (
          <section key={c.name} className="card">
            <h2>
              {c.name}
              {cd?.isNew && <span className="badge">등장</span>}
            </h2>
            {c.fields.map((f) =>
              f.label === ITEMS_LABEL ? (
                <Items key={f.label} field={f} diff={cd?.items} />
              ) : (
                <Field key={f.label} field={f} change={cd?.fields[f.label]} />
              ),
            )}
          </section>
        );
      })}

      {diff.departed.length > 0 && <p className="departed">이번 턴에 빠진 인물: {diff.departed.join(', ')}</p>}
    </>
  );
}
