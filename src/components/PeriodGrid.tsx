import type { CSSProperties, ReactNode } from 'react';
import { wxKey } from '../bazi/chart';

// 大运、大限、流年、流月、流日通用的格子：上面一两行小字，中间两个字竖排，右边可带十神简称，底下是批注。
// 三套盘都用这一种排法，格子按列对齐，不横滑。宽屏时标题放在左边，和大表的行名对齐。
// 平时全是墨色，只有选中的那格上五行色，眼睛才知道看哪里。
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

export function PeriodGrid({ title, extra, cols, wide = cols, items, onPick }: { title: string; extra?: ReactNode; cols: number; wide?: number; items: Period[]; onPick: (i: number) => void }) {
  return (
    <section className="pg">
      <h3>{title}</h3>
      {extra && <div className="pg-note">{extra}</div>}
      <div className="pg-grid" style={{ '--cols': cols, '--wide': wide } as CSSProperties}>
        {items.map((p, i) => (
          <button type="button" key={p.key} className={`${p.on ? 'on' : ''}${p.today ? ' is-today' : ''}`} aria-pressed={Boolean(p.on)} onClick={() => onPick(i)}>
            {p.top.map((t, k) => <small key={k}>{t}</small>)}
            <span className="pg-main">
              {[...p.main].slice(0, 2).map((ch, k) => (
                <span key={k} className="pg-ch">
                  <b className={p.on && p.side && wxKey(ch) ? `wx-${wxKey(ch)}` : undefined}>{ch}</b>
                  {p.side && <i>{p.side[k]}</i>}
                </span>
              ))}
            </span>
            {p.foot?.map((t, k) => <small key={k}>{t}</small>)}
            {p.tags?.map((t) => <em key={t}>{t}</em>)}
          </button>
        ))}
      </div>
    </section>
  );
}
