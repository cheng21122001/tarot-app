import { useEffect } from 'react';
import type { Hint } from '../hints/resolve';
import './hint.css';

// 点盘上的字后从底部升起的解释卡片。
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
    </aside>
  );
}
