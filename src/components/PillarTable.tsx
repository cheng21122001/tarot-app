import { Fragment, type ReactNode } from 'react';
import type { Column } from '../bazi/columns';
import { Gz } from './Gz';

// 八字大表：每柱一列，每种信息一行，四柱和岁运用的是同一张。颜色只给干支大字，其余都是墨色。
// split 是第几列开始算岁运，前面空出一道缝。
export function PillarTable({ cols, split = 0 }: { cols: Column[]; split?: number }) {
  const each = (cell: (c: Column) => ReactNode) => cols.map((c, i) => (
    <Fragment key={c.label}>
      {split > 0 && i === split && <td className="gap" />}
      {cell(c)}
    </Fragment>
  ));
  const row = (name: string, cell: (c: Column) => ReactNode, cls = '') => (
    <tr className={cls}>
      <th scope="row">{name}</th>
      {each((c) => <td>{c.gz ? cell(c) : '—'}</td>)}
    </tr>
  );
  return (
    <table className={`pt${cols.length > 5 ? ' dense' : ''}`}>
      <thead>
        <tr>
          <th />
          {each((c) => <th scope="col">{c.label}</th>)}
        </tr>
      </thead>
      <tbody>
        {row('天干', (c) => <Gz text={c.gz[0]} className="glyph" hint={`bz-gan|${c.gz[0]}|${c.label}/${c.star === '日主' ? '' : c.star}`} />, 'stem')}
        {row('地支', (c) => <Gz text={c.gz[1]} className="glyph" hint={`bz-zhi|${c.gz[1]}|${c.label}`} />, 'branch')}
        {row('主星', (c) => <span data-hint={`bz-ss|${c.star}|${c.label}`}>{c.star}</span>, 'star')}
        {row('藏干', (c) => c.hidden.map((h) => (
          <span key={h.gan} className="hid" data-hint={`bz-hid|${h.gan}|${c.label}/${h.ss}`}><b>{h.gan}</b>{h.ss}</span>
        )), 'first')}
        {row('地势', (c) => <span data-hint={`bz-dishi|${c.stage}`}>{c.stage}</span>, 'first')}
        {row('自坐', (c) => <span data-hint={`bz-dishi|${c.self}`}>{c.self}</span>)}
        {row('纳音', (c) => c.naYin && <span data-hint={`bz-nayin|${c.naYin}`}>{c.naYin}</span>)}
        {row('神煞', (c) => c.sha.map((s) => <span key={s} className="sha" data-hint={`bz-sha|${s}|${c.label}`}>{s === '天乙贵人' ? '天乙' : s === '十恶大败' ? '十恶' : s}</span>), 'first')}
      </tbody>
    </table>
  );
}
