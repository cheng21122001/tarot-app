import { shiShen, wxKey, WU_XING_ORDER, type BaziChart, type WuXing } from '../bazi/chart';
import { weights } from '../bazi/columns';

const GAN_OF: Record<WuXing, string> = { 木: '甲乙', 火: '丙丁', 土: '戊己', 金: '庚辛', 水: '壬癸' };
const [CX, CY, R, NODE] = [170, 150, 96, 29];
const point = (i: number, r = R) => {
  const a = ((i * 72 - 90) * Math.PI) / 180;
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)] as const;
};

// 五行生克图：日主的五行在最上面，顺时针一圈是相生，中间的线是相克。
export function WuXingRing({ chart: c }: { chart: BaziChart }) {
  const day = c.pillars[2].gan;
  const w = weights(c);
  const me = WU_XING_ORDER.indexOf(c.dayMaster[1] as WuXing);
  const order = [0, 1, 2, 3, 4].map((i) => WU_XING_ORDER[(me + i) % 5]);
  // 两个圆之间的线，两端各让出圆的半径
  const between = (i: number, j: number) => {
    const [x1, y1] = point(i);
    const [x2, y2] = point(j);
    const d = Math.hypot(x2 - x1, y2 - y1);
    const [ux, uy] = [((x2 - x1) / d) * (NODE + 5), ((y2 - y1) / d) * (NODE + 5)];
    return `M${x1 + ux} ${y1 + uy}L${x2 - ux} ${y2 - uy}`;
  };
  return (
    <svg className="ring" viewBox="0 0 340 278" role="img" aria-label={`五行占比：${order.map((x) => `${x}${w.wuXing[x]}%`).join('，')}`}>
      <defs>
        <marker id="ring-arrow" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L8 4L0 8z" /></marker>
      </defs>
      {order.map((_, i) => <path key={`s${i}`} className="sheng" d={between(i, (i + 1) % 5)} markerEnd="url(#ring-arrow)" />)}
      {order.map((_, i) => <path key={`k${i}`} className="ke" d={between(i, (i + 2) % 5)} markerEnd="url(#ring-arrow)" />)}
      {order.map((x, i) => {
        const [px, py] = point(i);
        const side = i === 0 ? 0 : i < 3 ? 1 : -1;
        const names = [...GAN_OF[x]].map((g) => shiShen(day, g));
        return (
          <g key={x} className={`node wx-${['wood', 'fire', 'earth', 'metal', 'water'][WU_XING_ORDER.indexOf(x)]}`} data-hint={`bz-wx|${x}`}>
            <circle cx={px} cy={py} r={NODE} />
            <text x={px} y={py - 1} className="n">{x}</text>
            <text x={px} y={py + 16} className="p">{w.wuXing[x]}%</text>
            {side === 0 ? (
              <text x={px} y={py - NODE - 8} className="s">日主{day} · {names.join(' ')}</text>
            ) : (
              names.map((n, k) => <text key={n} x={px + side * (NODE + 7)} y={py - 2 + k * 16} className="s" textAnchor={side > 0 ? 'start' : 'end'}>{n}</text>)
            )}
          </g>
        );
      })}
    </svg>
  );
}

// 十神占比：十个都列，没有的是 0。
export function ShiShenBars({ chart }: { chart: BaziChart }) {
  const rows = weights(chart).shiShen;
  const max = Math.max(...rows.map((r) => r.pct), 1);
  return (
    <div className="ssb">
      {rows.map((r) => (
        <div key={r.name} data-hint={`bz-ss|${r.name}|`} className={r.pct ? '' : 'zero'}>
          <span>{r.name}</span>
          <i><b className={`bg-${wxKey(GAN_OF[r.wx][0])}`} style={{ width: `${(r.pct / max) * 100}%` }} /></i>
          <span className="v">{r.pct}%</span>
        </div>
      ))}
    </div>
  );
}
