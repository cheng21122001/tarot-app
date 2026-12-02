import { dashaText, formatDeg, md, NAKSHATRAS, PLANET_NAMES, PLANET_SHORT, saturnFromMoon, SIGNS, subPeriods, ymd, type VedicChart } from '../vedic/chart';
import { functionalRole } from '../vedic/extra';
import { sunMonths } from '../vedic/months';
import '../components/chart.css';
import './vedic.css';

// 南印度式星盘：十二星座位置固定，绕成一圈；上升所在格标「升」。
const CELL: [number, number][] = [
  [1, 2], [1, 3], [1, 4], [2, 4], [3, 4], [4, 4], [4, 3], [4, 2], [4, 1], [3, 1], [2, 1], [1, 1],
];

export function VedicView({ chart: c, showYear = false }: { chart: VedicChart; showYear?: boolean }) {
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
      {!c.timeKnown && <p className="hint">时辰不详：没有上升，宫位从月亮所在星座数起。</p>}

      <table className="v-table">
        <thead>
          <tr><th>星</th><th>星座</th><th>宫</th><th>星宿</th><th /></tr>
        </thead>
        <tbody>
          {c.lagna && (
            <tr className="asc-row">
              <td data-hint="vd-term|上升">上升</td>
              <td>{SIGNS[c.lagna.sign]} <small>{formatDeg(c.lagna.deg)}</small></td>
              <td>1</td>
              <td data-hint={`vd-nak|${c.lagna.nak}|${c.lagna.pada}|上升`}>{NAKSHATRAS[c.lagna.nak][1]}<small>{c.lagna.pada}</small></td>
              <td />
            </tr>
          )}
          {c.planets.map((p) => (
            <tr key={p.id}>
              <td data-hint={`vd-planet|${PLANET_NAMES[p.id]}|${SIGNS[p.sign]}/${p.house}`}>{PLANET_NAMES[p.id]}</td>
              <td><span data-hint={`vd-sign|${SIGNS[p.sign]}|${p.house}`}>{SIGNS[p.sign]} <small>{formatDeg(p.deg)}</small></span><br /><small className={p.sign === p.navamsa ? 'vargo' : ''} data-hint={`vd-d9|${p.id}`}>D9 {SIGNS[p.navamsa]}</small></td>
              <td>{p.house}</td>
              <td data-hint={`vd-nak|${p.nak}|${p.pada}|${PLANET_NAMES[p.id]}`}>{NAKSHATRAS[p.nak][1]}<small>{p.pada}</small></td>
              <td className="tags">
                {p.dignity && <em className={p.dignity === '落陷' ? 'down' : 'up'} data-hint={`vd-term|${p.dignity}`}>{p.dignity}</em>}
                {p.retro && p.id !== 'rahu' && p.id !== 'ketu' && <em data-hint="vd-term|逆行">逆行</em>}
                {(() => { const r = functionalRole(c, p.id).role; return r === '中性' ? null : <em className={r === '凶' ? 'down' : 'up'} data-hint={`vd-planet|${PLANET_NAMES[p.id]}|${SIGNS[p.sign]}/${p.house}`}>{r === '大吉' ? '大吉星' : r === '吉' ? '吉星' : '凶星'}</em>; })()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3 className="chart-h">大运 <small>{c.dashaBalance}</small></h3>
      <div className="dayun" data-hscroll>
        {c.mahadashas.map((d, i) => (
          <div key={d.start.getTime()} className={d === c.currentMd ? 'now' : ''} data-hint={`vd-md|${i}`}>
            <span className="g">{PLANET_SHORT[d.lord]}</span>
            <small>{ymd(d.start, c.tz).slice(0, 4)}</small>
            <small>{Math.max(0, Number(ymd(d.start, c.tz).slice(0, 4)) - c.birthYear)}岁</small>
          </div>
        ))}
      </div>

      {!showYear && c.currentMd && (
        <>
          <h3 className="chart-h">{PLANET_NAMES[c.currentMd.lord]}大运里的小运</h3>
          <ul className="v-list">
            {c.antardashas.map((d, k) => (
              <li key={d.start.getTime()} className={d === c.currentAd ? 'now' : ''} data-hint={`vd-ad|${c.mahadashas.indexOf(c.currentMd!)}|${k}`}>
                <span>{PLANET_NAMES[d.lord]}</span>
                <small>{ymd(d.start, c.tz)} 起</small>
              </li>
            ))}
          </ul>
        </>
      )}

      {showYear && (
        <>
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

          <h3 className="chart-h">太阳月</h3>
          <div className="liuyue">
            {sunMonths(c).map((m, k) => (
              <div key={m.start + m.sign} className={m.tags.length ? 'marked' : ''} data-hint={`vd-sunmonth|${k}`}>
                <span className="g">{SIGNS[m.sign]}</span>
                <small>{m.start} 起</small>
                <small>第{m.house}宫</small>
                {m.tags.map((t) => <em key={t} className="yue-tag">{t}</em>)}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
