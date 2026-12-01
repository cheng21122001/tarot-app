import { useState } from 'react';
import type { Relation } from '../bazi/relations';
import { RelationItems, Terms } from './HintCard';

// 盘下面的「盘中要点」：按重要程度排好的关系，先列重要的，其余点开再看。
export function RelationList({ items, plain }: { items: Relation[]; plain?: string }) {
  const [all, setAll] = useState(false);
  if (!items.length) return null;
  const main = items.filter((r) => r.weight >= 6);
  const shown = all || main.length === 0 ? items : main;
  return (
    <section className="block rel-block">
      {plain && (
        <div className="plain">
          <h3>简单说</h3>
          <p>{plain}</p>
        </div>
      )}
      <h2>盘中要点</h2>
      <Terms texts={shown.flatMap((r) => [r.title, r.text])} limit={14} />
      <RelationItems items={shown} />
      {items.length > shown.length && (
        <button type="button" className="link" onClick={() => setAll(true)}>
          还有 {items.length - shown.length} 条次要的
        </button>
      )}
    </section>
  );
}
