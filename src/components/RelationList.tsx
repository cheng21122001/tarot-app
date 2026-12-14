import { useState } from 'react';
import type { Relation } from '../bazi/relations';
import { RelationItems, Terms } from './HintCard';

// 「盘中要点」：按重要程度排好的关系，先列重要的，其余点开再看。每条先露两行，点一下看全。
export function RelationList({ items, note }: { items: Relation[]; note?: string }) {
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState(false);
  if (!items.length) return null;
  const main = items.filter((r) => r.weight >= 6);
  const shown = all || main.length === 0 ? items : main;
  return (
    <section className="block rel-block">
      <h2>
        盘中要点{note && <small>{note}</small>}
        <button type="button" className="link" onClick={() => setOpen(!open)}>{open ? '全部收起' : '全部展开'}</button>
      </h2>
      <RelationItems key={String(open)} items={shown} open={open} />
      {items.length > shown.length && (
        <button type="button" className="link" onClick={() => setAll(true)}>
          还有 {items.length - shown.length} 条次要的
        </button>
      )}
      <Terms texts={shown.flatMap((r) => [r.title, r.text])} limit={14} />
    </section>
  );
}
