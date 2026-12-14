import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { findTerms } from '../hints/glossary';
import type { Hint } from '../hints/resolve';
import './hint.css';

// 记住刚点的字，卡片升起来时如果盖住它就把页面往上推一点。
let lastTap: Element | null = null;
if (typeof document !== 'undefined') document.addEventListener('click', (e) => { lastTap = e.target as Element; }, true);

// 点盘上的字出来的解释卡片：手机上从底部升起，宽屏放在右栏。下面列出和这个字有关的牵连。
export function HintCard({ hint, onClose }: { hint: Hint | null; onClose: () => void }) {
  useEffect(() => {
    if (!hint) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hint, onClose]);
  const ref = useRef<HTMLElement>(null);
  // 宽屏时点的字在右半边，卡片就放左边，不盖住它
  const [left, setLeft] = useState(false);
  useLayoutEffect(() => {
    if (!hint || !lastTap?.isConnected || ref.current?.contains(lastTap)) return;
    setLeft(lastTap.getBoundingClientRect().right > window.innerWidth - 420);
  }, [hint]);
  useEffect(() => {
    const card = ref.current;
    if (!hint || !card) return;
    card.scrollTop = 0;
    if (getComputedStyle(card).position !== 'fixed') {
      card.parentElement?.scrollTo(0, 0);
      return;
    }
    if (!lastTap?.isConnected || card.contains(lastTap)) return;
    // 用布局高度算，不受升起动画影响
    const top = window.innerHeight - parseFloat(getComputedStyle(card).bottom) - card.offsetHeight;
    const tap = lastTap.getBoundingClientRect();
    const over = tap.bottom + 12 - top;
    const box = card.getBoundingClientRect();
    if (over > 0 && tap.right > box.left && tap.left < box.right) window.scrollBy({ top: over, behavior: 'smooth' });
  }, [hint]);
  if (!hint) return null;
  return (
    <aside ref={ref} className={`hint-card${left ? ' at-left' : ''}`} role="dialog" aria-label={hint.title}>
      <div className="hint-head">
        <strong>{hint.title}</strong>
        <button type="button" className="link" onClick={onClose}>收起</button>
      </div>
      {hint.lines.map((l, i) => <p key={i}>{l}</p>)}
      {hint.related && hint.related.length > 0 && (
        <section className="hint-related">
          <h4>牵连</h4>
          <RelationItems key={hint.title} items={hint.related} />
        </section>
      )}
      <Terms texts={[hint.title, ...hint.lines, ...(hint.related ?? []).flatMap((r) => [r.title, r.text])]} />
    </aside>
  );
}

export function RelationItems({ items, open = false }: { items: { title: string; text: string }[]; open?: boolean }) {
  return (
    <ul className="rel-list">
      {items.map((r, i) => <RelationItem key={`${i}${r.title}`} item={r} open={open} />)}
    </ul>
  );
}

function RelationItem({ item, open: initial }: { item: { title: string; text: string }; open: boolean }) {
  const [open, setOpen] = useState(initial);
  return (
    <li>
      <button type="button" aria-expanded={open} className={open ? 'open' : ''} onClick={() => setOpen(!open)}>
        <strong>{item.title}</strong>
        <span>{item.text}</span>
      </button>
    </li>
  );
}

// 看不懂的词：文字里出现的术语，各给一句白话。
export function Terms({ texts, limit = 8 }: { texts: string[]; limit?: number }) {
  const terms = findTerms(texts, limit);
  if (!terms.length) return null;
  return (
    <details className="terms">
      <summary>看不懂的词（{terms.length}）</summary>
      <dl>
        {terms.map((t) => (
          <div key={t.term}>
            <dt>{t.term}</dt>
            <dd>{t.text}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
