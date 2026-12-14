import type { ReactNode } from 'react';
import { wxKey } from '../bazi/chart';

// 大运、大限、流年、流月、流日通用的格子：上面一两行小字，中间两个字竖排，右边可带十神简称，底下是批注。
// 三套盘都用这一种排法，格子按列对齐，不横滑。
export interface Period {
  key: string | number;
  top: string[];
  main: string; // 两个字，竖着排
  side?: [string, string]; // 两个字各自的十神简称
  foot?: string[];
  tags?: string[];
  on?: boolean; // 选中
  today?: boolean; // 今天所在
}

export function PeriodGrid({ title, extra, cols, items, onPick }: { title: string; extra?: ReactNode; cols: number; items: Period[]; onPick: (i: number) => void }) {
  return (
    <section className="pg">
      <h3>{title}{extra && <span>{extra}</span>}</h3>
      <div className="pg-grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {items.map((p, i) => (
          <button type="button" key={p.key} className={`${p.on ? 'on' : ''}${p.today ? ' is-today' : ''}`} aria-pressed={Boolean(p.on)} onClick={() => onPick(i)}>
            {p.top.map((t, k) => <small key={k}>{t}</small>)}
            {[...p.main].slice(0, 2).map((ch, k) => (
              <span key={k} className="pg-ch">
                <b className={wxKey(ch) && p.side ? `wx-${wxKey(ch)}` : undefined}>{ch}</b>
                {p.side && <i>{p.side[k]}</i>}
              </span>
            ))}
            {p.foot?.map((t, k) => <small key={k}>{t}</small>)}
            {p.tags?.map((t) => <em key={t}>{t}</em>)}
          </button>
        ))}
      </div>
    </section>
  );
}
