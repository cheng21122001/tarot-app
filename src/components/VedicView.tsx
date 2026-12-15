import { panchang } from '../vedic/panchang';
import { dashaText, formatDeg, md, NAKSHATRAS, PLANET_NAMES, PLANET_SHORT, saturnFromMoon, SIGNS, subPeriods, ymd, type VedicChart } from '../vedic/chart';
import { sunMonths } from '../vedic/months';
import { currentMonthIndex } from '../lib/months';
import { PeriodGrid } from './PeriodGrid';
import { YearGrid } from './YearGrid';
import './chart.css';
import './vedic.css';

// 南印度式星盘：十二星座位置固定，绕成一圈；上升所在格标「升」。
const CELL: [number, number][] = [
  [1, 2], [1, 3], [1, 4], [2, 4], [3, 4], [4, 4], [4, 3], [4, 2], [4, 1], [3, 1], [2, 1], [1, 1],
];

export function VedicView({ chart: c }: { chart: VedicChart }) {
  return (
    <div className="chart vedic">
      <div className="si-chart">
        {SIGNS.map((name, s) => {
          const [row, col] = CELL[s];
          const here = c.planets.filter((p) => p.sign === s);
          const house = ((s - c.baseSign + 12) % 12) + 1;
          return (
            <div key={s} className={`si-cell${c.lagna?.sign === s ? ' asc' : ''}`} style={{ gridRow: row, gridColumn: col }}>
              <span className="si-sign" data-hint={`vd-sign|${name}|${house}`}>{name}<small>{house}</small></span>
              <span className="si-planets">
                {c.lagna?.sign === s && <b className="si-asc" data-hint="vd-term|升">升</b>}
                {here.map((p) => (
                  <span key={p.id} className={p.dignity === '入旺' ? 'up' : p.dignity === '落陷' ? 'down' : ''} data-hint={`vd-planet|${PLANET_NAMES[p.id]}|${SIGNS[p.sign]}/${p.house}`}>
                    {PLANET_SHORT[p.id]}
                    {p.retro && p.id !== 'rahu' && p.id !== 'ketu' && <sup>R</sup>}
                  </span>
                ))}
              </span>
            </div>
          );
        })}
        <div className="si-center">
          <strong>{c.lagna ? `${SIGNS[c.lagna.sign]}上升` : '月亮为第一宫'}</strong>
          <span>月亮 {SIGNS[c.moon.sign]} · {NAKSHATRAS[c.moon.nak][1]}宿</span>
          <small>恒星黄道 · Lahiri</small>
        </div>
      </div>
      <p className="si-legend">字色：<span className="up">绿＝入旺</span>　<span className="down">红＝落陷</span>　R＝逆行</p>
      {!c.timeKnown && <p className="hint">时辰不详：没有上升，宫位从月亮所在星座数起。</p>}

      <table className="v-table">
        <thead>
          <tr><th>星</th><th>星座</th><th>宫</th><th>星宿</th><th>D9</th><th>状态</th></tr>
        </thead>
        <tbody>
          {c.lagna && (
            <tr className="asc-row">
              <td data-hint="vd-term|上升">上升</td>
              <td>{SIGNS[c.lagna.sign]} <small>{formatDeg(c.lagna.deg)}</small></td>
              <td>1</td>
              <td data-hint={`vd-nak|${c.lagna.nak}|${c.lagna.pada}|上升`}>{NAKSHATRAS[c.lagna.nak][1]}<small>{c.lagna.pada}</small></td>
              <td>{SIGNS[(c.lagna.nak * 4 + c.lagna.pada - 1) % 12]}</td>
              <td />
            </tr>
          )}
          {c.planets.map((p) => (
            <tr key={p.id}>
              <td data-hint={`vd-planet|${PLANET_NAMES[p.id]}|${SIGNS[p.sign]}/${p.house}`}>{PLANET_NAMES[p.id]}</td>
              <td><span data-hint={`vd-sign|${SIGNS[p.sign]}|${p.house}`}>{SIGNS[p.sign]} <small>{formatDeg(p.deg)}</small></span></td>
              <td>{p.house}</td>
              <td data-hint={`vd-nak|${p.nak}|${p.pada}|${PLANET_NAMES[p.id]}`}>{NAKSHATRAS[p.nak][1]}<small>{p.pada}</small></td>
              <td className={p.sign === p.navamsa ? 'vargo' : ''} data-hint={`vd-d9|${p.id}`}>{SIGNS[p.navamsa]}</td>
              <td className="tags">
                {p.dignity && <em className={p.dignity === '落陷' ? 'down' : 'up'} data-hint={`vd-term|${p.dignity}`}>{p.dignity}</em>}
                {p.retro && p.id !== 'rahu' && p.id !== 'ketu' && <em data-hint="vd-term|逆行">逆行</em>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3 className="pc-title" data-hint="vd-term|Panchang">出生 Panchang</h3>
      <dl className="pc-list">
        {panchang(c).map((x) => (
          <div key={x.label} data-hint={`vd-pc|${x.label}`}><dt>{x.label}</dt><dd>{x.value}</dd></div>
        ))}
      </dl>
    </div>
  );
}

export function VedicLuckView({ chart: c, onYear, onSpec }: { chart: VedicChart; onYear: (y: number) => void; onSpec: (spec: string) => void }) {
  const yearOf = (d: Date) => Number(ymd(d, c.tz).slice(0, 4));
  const months = sunMonths(c);
  const nowMonth = currentMonthIndex(months.map((m) => m.start), c.year);
  return (
    <div className="chart vedic">
      <PeriodGrid
        title="大运"
        extra={c.dashaBalance}
        cols={10}
        items={c.mahadashas.map((d) => ({ key: d.start.getTime(), top: [`${Math.max(0, yearOf(d.start) - c.birthYear)}岁`, String(Math.max(c.birthYear, yearOf(d.start)))], main: PLANET_NAMES[d.lord], on: d === c.currentMd }))}
        onPick={(i) => (c.mahadashas[i] === c.currentMd ? onSpec(`vd-md|${i}`) : onYear(Math.max(c.birthYear, yearOf(c.mahadashas[i].start) + 1)))}
      />
      <YearGrid
        from={c.currentMd ? Math.max(c.birthYear, yearOf(c.currentMd.start)) : c.year}
        to={c.currentMd ? yearOf(c.currentMd.end) : c.year + 9}
        year={c.year}
        birthYear={c.birthYear}
        realAge
        note="格子里是那年年中走的小运"
        mainOf={(y) => {
          const t = Date.UTC(y, 6, 1);
          const inside = (d: { start: Date; end: Date }) => d.start.getTime() <= t && t < d.end.getTime();
          const big = c.mahadashas.find(inside);
          const ad = big && subPeriods(big).find(inside);
          return ad ? PLANET_NAMES[ad.lord] : '';
        }}
        onPick={onYear}
      />

      <h3 className="chart-h">{c.year} 年的大运小运</h3>
      <ul className="v-list">
        {c.yearDashas.map((x) => (
          <li key={x.ad.start.getTime()} className={x.ad.lord === c.currentAd?.lord && x.md === c.currentMd ? 'now' : ''} data-hint={`vd-ad|${c.mahadashas.indexOf(x.md)}|${subPeriods(x.md).findIndex((a) => a.start.getTime() === x.ad.start.getTime())}`}>
            <span>{PLANET_NAMES[x.md.lord]} / {PLANET_NAMES[x.ad.lord]}</span>
            <small>{dashaText(x.ad, c.tz).replace(/^.*?（/, '').replace('）', '')}</small>
          </li>
        ))}
      </ul>

      <h3 className="chart-h">慢星行运 <small>宫位：从上升 / 从月亮</small></h3>
      <ul className="v-list">
        {(['jupiter', 'saturn', 'rahu', 'ketu'] as const).flatMap((id) =>
          c.transits[id].map((s, k) => {
            const sat = id === 'saturn' ? saturnFromMoon(s.fromMoon) : null;
            return (
              <li key={id + s.from.getTime()} data-hint={`vd-tr|${id}|${k}`}>
                <span>{PLANET_NAMES[id]} {SIGNS[s.sign]}</span>
                <small>
                  {md(s.from, c.tz)}–{md(s.to, c.tz)} · {s.fromLagna ?? '—'} / {s.fromMoon} 宫{sat ? ` · ${sat.replace(/（.*）/, '')}` : ''}
                </small>
              </li>
            );
          }),
        )}
      </ul>

      <PeriodGrid
        title="太阳月"
        extra="太阳走到哪个星座，点开看"
        cols={6}
        wide={12}
        items={months.map((m, k) => ({ key: m.start, top: [m.start, `第${m.house}宫`], main: SIGNS[m.sign], tags: m.tags, today: k === nowMonth }))}
        onPick={(k) => onSpec(`vd-sunmonth|${k}`)}
      />
    </div>
  );
}
