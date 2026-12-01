import { useEffect } from 'react';
import type { Hint } from '../hints/resolve';
import './hint.css';

// 点盘上的字后从底部升起的解释卡片；下面列出和这个字有关的牵连。
export function HintCard({ hint, onClose }: { hint: Hint | null; onClose: () => void }) {
  useEffect(() => {
    if (!hint) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hint, onClose]);
  if (!hint) return null;
  return (
    <aside className="hint-card" role="dialog" aria-label={hint.title}>
      <div className="hint-head">
        <strong>{hint.title}</strong>
        <button type="button" className="link" onClick={onClose}>收起</button>
      </div>
      {hint.lines.map((l, i) => <p key={i}>{l}</p>)}
      {hint.related && hint.related.length > 0 && (
        <section className="hint-related">
          <h4>牵连</h4>
          <RelationItems items={hint.related} />
        </section>
      )}
    </aside>
  );
}

export function RelationItems({ items }: { items: { title: string; text: string }[] }) {
  return (
    <ul className="rel-list">
      {items.map((r) => (
        <li key={r.title}>
          <strong>{r.title}</strong>
          <span>{r.text}</span>
        </li>
      ))}
    </ul>
  );
}
