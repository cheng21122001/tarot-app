import type { Column } from '../bazi/columns';
import { Gz } from './Gz';

// 八字大表：每柱一列，每种信息一行，四柱和岁运用的是同一张。
export function PillarTable({ cols, split = 0 }: { cols: Column[]; split?: number }) {
  const row = (name: string, cell: (c: Column) => React.ReactNode, cls = '') => (
    <tr className={cls}>
      <th scope="row">{name}</th>
      {cols.map((c, i) => <td key={c.label} className={split && i === split ? 'split' : undefined}>{c.gz ? cell(c) : '—'}</td>)}
    </tr>
  );
  return (
    <table className={`pt${cols.length > 5 ? ' dense' : ''}`}>
      <thead>
        <tr>
          <th />
          {cols.map((c, i) => <th key={c.label} scope="col" className={split && i === split ? 'split' : undefined}>{c.label}</th>)}
        </tr>
      </thead>
      <tbody>
        {row('主星', (c) => <span data-hint={`bz-ss|${c.star}|${c.label}`}>{c.star}</span>, 'head')}
        {row('天干', (c) => <Gz text={c.gz[0]} className="glyph" hint={`bz-gan|${c.gz[0]}|${c.label}/${c.star === '日主' ? '' : c.star}`} />, 'stem')}
        {row('地支', (c) => <Gz text={c.gz[1]} className="glyph" hint={`bz-zhi|${c.gz[1]}|${c.label}`} />, 'branch')}
        {row('藏干', (c) => c.hidden.map((h) => (
          <span key={h.gan} className="hid" data-hint={`bz-hid|${h.gan}|${c.label}/${h.ss}`}><Gz text={h.gan} />{h.ss}</span>
        )), 'band top')}
        {row('地势', (c) => <span data-hint={`bz-dishi|${c.stage}`}>{c.stage}</span>)}
        {row('自坐', (c) => <span data-hint={`bz-dishi|${c.self}`}>{c.self}</span>, 'band')}
        {row('纳音', (c) => c.naYin)}
        {row('神煞', (c) => c.sha.map((s) => <span key={s} className="sha" data-hint={`bz-sha|${s}|${c.label}`}>{s === '天乙贵人' ? '天乙' : s === '十恶大败' ? '十恶' : s}</span>), 'band top')}
      </tbody>
    </table>
  );
}
