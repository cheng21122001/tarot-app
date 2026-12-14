import { useState } from 'react';
import { ziweiPalaceHint, ziweiStarHint, type Hint } from '../hints/resolve';
import { sanFangOf, type ZBoard, type ZPalace, type ZStar } from '../ziwei/board';

const pn = (n: string) => (n.endsWith('宫') ? n : `${n}宫`);
const list = (stars: ZStar[]) => stars.map((s) => `${s.name}${s.bright ? `（${s.bright}）` : ''}${s.mutagen ? `化${s.mutagen}` : ''}`).join('、');

// 紫微方盘：一屏放得下的版本。窄的时候只放主星和辅星，杂曜点开宫位看；格子够宽时杂曜也列出来。
// 点一宫会把它的三方四正一起标出来。
export function ZiweiBoard({ board: b, onHint }: { board: ZBoard; onHint: (h: Hint) => void }) {
  const [picked, setPicked] = useState(() => b.palaces.findIndex((p) => p.name === '命宫'));
  const around = sanFangOf(picked);

  const openPalace = (p: ZPalace) => {
    setPicked(p.index);
    onHint(
      ziweiPalaceHint(p.name, p.isBody, [
        p.majors.length ? `主星：${list(p.majors)}。` : `没有主星，借对宫${pn(b.palaces[(p.index + 6) % 12].name)}的星来看：${list(b.palaces[(p.index + 6) % 12].majors) || '对宫也没有主星'}。`,
        p.minors.length ? `辅星：${list(p.minors)}。` : '',
        p.adjs.length ? `杂曜：${p.adjs.map((s) => s.name).join('、')}。` : '',
        `三方四正：${sanFangOf(p.index).map((k) => pn(b.palaces[k].name)).join('、')}。`,
        `大限 ${p.range[0]}–${p.range[1]} 岁；小限 ${p.ages.slice(0, 6).join('、')} 岁；长生十二神在${p.changSheng}。`,
      ]),
    );
  };
  const star = (s: ZStar, p: ZPalace, cls: string) => (
    <button type="button" key={s.name} className={cls} onClick={() => { setPicked(p.index); onHint(ziweiStarHint(s.name, p.name, p.majors.map((m) => m.name))); }}>
      {s.name}
      {s.bright && <small>{s.bright}</small>}
      {s.mutagen && <em className={`mut mut-${s.mutagen}`}>{s.mutagen}</em>}
    </button>
  );

  return (
    <div className="zb">
      {b.palaces.map((p) => (
        <div key={p.name} className={`zb-cell${p.index === picked ? ' picked' : around.includes(p.index) ? ' around' : ''}`} style={{ gridRow: p.row, gridColumn: p.col }}>
          <div className="zb-stars">
            {p.majors.map((s) => star(s, p, 'zb-major'))}
            <div className="zb-minors">{p.minors.map((s) => star(s, p, 'zb-minor'))}</div>
            <div className="zb-minors zb-adjs">{p.adjs.map((s) => star(s, p, 'zb-minor'))}</div>
          </div>
          <button type="button" className="zb-foot" onClick={() => openPalace(p)}>
            <span className="zb-range">
              {p.range[0]}–{p.range[1]}
              {p.name === b.decade && <em>限</em>}
              {p.name === b.yearly && <em>年</em>}
            </span>
            <span className="zb-name">
              <strong>{p.name}{p.isBody && <i>身</i>}</strong>
              <small>{p.stem}{p.branch}</small>
            </span>
          </button>
        </div>
      ))}
      <div className="zb-center">
        <strong>{b.fiveElements}</strong>
        <span>命主 {b.soul}</span>
        <span>身主 {b.body}</span>
        <small>限 当前大限　年 流年命宫</small>
      </div>
    </div>
  );
}
