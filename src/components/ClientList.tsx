import { memo, useMemo } from 'react';
import { birthSolar, buildChart } from '../bazi/chart';
import type { Client } from '../domain/types';
import { groupByInitial } from '../lib/initial';

// 名单怎么分组：按拼音、按日主、按属相、按最近添加的月份
export const GROUPS = ['姓名', '日主', '属相', '最近添加'] as const;
export type GroupBy = (typeof GROUPS)[number];
const GAN_WX = ['甲木', '乙木', '丙火', '丁火', '戊土', '己土', '庚金', '辛金', '壬水', '癸水'];
const SHENG_XIAO = [...'鼠牛虎兔龙蛇马羊猴鸡狗猪'];

const THIS_YEAR = new Date().getFullYear();

// 命主名单：按拼音首字母分组，一人一行，名字在左、四柱在右。能按称呼、备注、干支搜。
export const ClientList = memo(function ClientList({ clients, query, group = '姓名', current, onOpen }: { clients: Client[]; query: string; group?: GroupBy; current?: string; onOpen: (id: string) => void }) {
  const rows = useMemo(
    () => clients.map((c) => {
      const pillars = buildChart(c.birth, THIS_YEAR)?.pillars.map((p) => p.gan + p.zhi) ?? null;
      const day = pillars ? GAN_WX.find((x) => x[0] === pillars[2][0])! : '';
      // 属相按年柱，立春换
      const animal = pillars ? SHENG_XIAO['子丑寅卯辰巳午未申酉戌亥'.indexOf(pillars[0][1])] : '';
      const born = birthSolar(c.birth)?.y;
      return { c, pillars, born, day, animal, words: pillars ? `${pillars.join(' ')} ${day} 日主${day} 属${animal} ${born}` : '' };
    }),
    [clients],
  );
  const q = query.trim().toLowerCase();
  const shown = q ? rows.filter(({ c, words }) => c.name.toLowerCase().includes(q) || c.note.toLowerCase().includes(q) || words.includes(q)) : rows;
  if (!shown.length) return <p className="empty">{clients.length ? '没有匹配的命主。' : '还没有命主。点「添加」录入第一位的出生信息，就能排盘。'}</p>;
  const bucket = (keys: string[], keyOf: (x: (typeof rows)[number]) => string) =>
    [...keys, '没填完'].map((letter) => ({ letter, items: groupByInitial(shown.filter((x) => (keyOf(x) || '没填完') === letter), (x) => x.c.name).flatMap((g) => g.items) })).filter((g) => g.items.length);
  const added = (x: (typeof rows)[number]) => {
    const d = new Date(x.c.createdAt);
    return `${d.getFullYear()}年${d.getMonth() + 1}月`;
  };
  const byAdded = [...shown].sort((a, b) => b.c.createdAt.localeCompare(a.c.createdAt));
  const groups = group === '日主' ? bucket(GAN_WX, (x) => x.day)
    : group === '属相' ? bucket(SHENG_XIAO, (x) => x.animal)
    : group === '最近添加' ? [...new Set(byAdded.map(added))].map((letter) => ({ letter, items: byAdded.filter((x) => added(x) === letter) }))
    : groupByInitial(shown, (x) => x.c.name);
  return (
    <>
      {groups.map((g) => (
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
                    <span className="row-gz">{pillars.join(' ')}</span>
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
