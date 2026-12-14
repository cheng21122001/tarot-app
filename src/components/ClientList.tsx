import { memo, useMemo } from 'react';
import { birthSolar, buildChart } from '../bazi/chart';
import type { Client } from '../domain/types';
import { groupByInitial } from '../lib/initial';
import { Gz } from './Gz';

const THIS_YEAR = new Date().getFullYear();

// 命主名单：按拼音首字母分组，一人一行，名字在左、四柱在右。能按称呼、备注、干支搜。
export const ClientList = memo(function ClientList({ clients, query, current, onOpen }: { clients: Client[]; query: string; current?: string; onOpen: (id: string) => void }) {
  const rows = useMemo(
    () => clients.map((c) => ({ c, pillars: buildChart(c.birth, THIS_YEAR)?.pillars.map((p) => p.gan + p.zhi) ?? null, born: birthSolar(c.birth)?.y })),
    [clients],
  );
  const q = query.trim().toLowerCase();
  const shown = q ? rows.filter(({ c, pillars }) => c.name.toLowerCase().includes(q) || c.note.toLowerCase().includes(q) || pillars?.join(' ').includes(q)) : rows;
  if (!shown.length) return <p className="empty">{clients.length ? '没有匹配的命主。' : '还没有命主。点「添加」录入第一位的出生信息，就能排盘。'}</p>;
  return (
    <>
      {groupByInitial(shown, (x) => x.c.name).map((g) => (
        <section key={g.letter} className="letter-group">
          <h2 className="letter">{g.letter}</h2>
          <ul className="rows">
            {g.items.map(({ c, pillars, born }) => (
              <li key={c.id}>
                <button type="button" className={`row${c.id === current ? ' on' : ''}`} aria-current={c.id === current ? 'true' : undefined} onClick={() => onOpen(c.id)}>
                  <span className="row-main">
                    <span className="row-title kai">{c.name || '未填称呼'}</span>
                    {born !== undefined && <small>{c.birth.gender === 'male' ? '男' : '女'} {born}</small>}
                  </span>
                  {pillars ? (
                    <span className="row-gz">{pillars.map((p, i) => <Gz key={i} text={p} />)}</span>
                  ) : (
                    <span className="row-sub">没填完</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
});
