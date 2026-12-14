import { WU_XING_ORDER, type BaziChart } from '../bazi/chart';
import { monthTags } from '../bazi/months';
import { shenSha } from '../bazi/shensha';
import { currentMonthIndex } from '../lib/months';
import { useCenterNow } from '../lib/useCenterNow';
import { Gz } from './Gz';
import { YearStrip } from './YearStrip';
import './chart.css';

const WX_KEYS = ['wood', 'fire', 'earth', 'metal', 'water'];

// 本命：四柱、五行分布、基本信息、神煞。
export function ChartView({ chart: c }: { chart: BaziChart }) {
  const total = WU_XING_ORDER.reduce((n, w) => n + c.wuXing[w], 0);
  return (
    <div className="chart">
      <div className="pillars" style={{ gridTemplateColumns: `2.6em repeat(${c.pillars.length}, 1fr)` }}>
        <span className="rl" />
        {c.pillars.map((p) => <span key={p.label} className="col-head">{p.label.slice(0, 1)}</span>)}
        <span className="rl">十神</span>
        {c.pillars.map((p) => <span key={p.label} className={`ss${p.ganShiShen === '日主' ? ' me' : ''}`} data-hint={`bz-ss|${p.ganShiShen}|${p.label}`}>{p.ganShiShen}</span>)}
        <span className="rl">天干</span>
        {c.pillars.map((p) => <Gz key={p.label} text={p.gan} className="glyph" hint={`bz-gan|${p.gan}|${p.label}/${p.ganShiShen === '日主' ? '' : p.ganShiShen}`} />)}
        <span className="rl">地支</span>
        {c.pillars.map((p) => <Gz key={p.label} text={p.zhi} className="glyph" hint={`bz-zhi|${p.zhi}|${p.label}`} />)}
        <span className="rl">藏干</span>
        {c.pillars.map((p) => (
          <span key={p.label} className="hidden">
            {p.hidden.map((h) => (
              <span key={h.gan} data-hint={`bz-hid|${h.gan}|${p.label}/${h.shiShen}`}>
                <Gz text={h.gan} />
                <small>{h.shiShen}</small>
              </span>
            ))}
          </span>
        ))}
        <span className="rl">纳音</span>
        {c.pillars.map((p) => <span key={p.label} className="minor">{p.naYin}</span>)}
        <span className="rl">星运</span>
        {c.pillars.map((p) => <span key={p.label} className="minor" data-hint={`bz-dishi|${p.diShi}`}>{p.diShi}</span>)}
      </div>

      <div className="wx-bar" aria-label={`五行 ${WU_XING_ORDER.map((w) => w + c.wuXing[w]).join(' ')}`}>
        <div className="wx-track">
          {WU_XING_ORDER.map((w, i) => c.wuXing[w] > 0 && <span key={w} className={`bg-${WX_KEYS[i]}`} style={{ flexGrow: c.wuXing[w] / total }} />)}
        </div>
        <div className="wx-legend">
          {WU_XING_ORDER.map((w, i) => (
            <span key={w} className={c.wuXing[w] ? `wx-${WX_KEYS[i]}` : 'zero'} data-hint={`bz-wx|${w}`}>
              {w}<b>{c.wuXing[w]}</b>
            </span>
          ))}
        </div>
      </div>

      <dl className="facts">
        <div data-hint="bz-fact|日主"><dt>日主</dt><dd><Gz text={c.dayMaster.slice(0, 1)} />{c.dayMaster.slice(1)}</dd></div>
        <div data-hint="bz-fact|月令"><dt>月令</dt><dd><Gz text={c.yueLing.slice(0, 1)} />{c.yueLing.slice(1, 2)}<small className="season">{c.yueLing.slice(3)}</small></dd></div>
        <div data-hint="bz-fact|空亡"><dt>空亡</dt><dd><Gz text={c.kongWang} /></dd></div>
        <div data-hint="bz-fact|胎元"><dt>胎元</dt><dd><Gz text={c.taiYuan} /></dd></div>
        {c.mingGong && <div data-hint="bz-fact|命宫"><dt>命宫</dt><dd><Gz text={c.mingGong} /></dd></div>}
        <div data-hint="bz-fact|起运"><dt>起运</dt><dd>{c.startYun.replace('起运', '')}</dd></div>
      </dl>

      {(() => {
        const ss = shenSha(c);
        return ss.length ? (
          <>
            <h3 className="chart-h">神煞 <small>旁证，点开看</small></h3>
            <div className="shensha">
              {ss.map((x) => (
                <span key={x.name} className="sha" data-hint={`bz-sha|${x.name}|${x.where.join('、')}`}>
                  {x.name}
                  <small>{x.where.map((w) => w.slice(0, 1)).join('')}</small>
                </span>
              ))}
            </div>
          </>
        ) : null;
      })()}
    </div>
  );
}

// 岁运：大运、流年和四柱并排，下面选大运、流年，再看十二流月。
export function LuckView({ chart: c, birthYear, onYear }: { chart: BaziChart; birthYear: number; onYear: (y: number) => void }) {
  const ref = useCenterNow<HTMLDivElement>(c.currentDaYun?.startYear);
  const nowMonth = currentMonthIndex(c.liuYue.map((m) => m.start), c.year);
  const yun = c.currentDaYun;
  return (
    <div className="chart">
      <div className="six" style={{ gridTemplateColumns: `repeat(${c.pillars.length + 2}, 1fr)` }}>
        <div className="luck" data-hint={`bz-ln|${c.liuNian.ganZhi}|${c.liuNian.shiShen}|${c.year}`}>
          <small>流年</small>
          <small>{c.liuNian.shiShen}</small>
          <Gz text={c.liuNian.ganZhi[0]} />
          <Gz text={c.liuNian.ganZhi[1]} />
        </div>
        <div className="luck" data-hint={yun ? `bz-dayun|${yun.ganZhi}|${yun.shiShen}|now` : undefined}>
          <small>大运</small>
          <small>{yun?.shiShen ?? '未起'}</small>
          {yun ? <><Gz text={yun.ganZhi[0]} /><Gz text={yun.ganZhi[1]} /></> : <><span>—</span><span>—</span></>}
        </div>
        {c.pillars.map((p) => (
          <div key={p.label}>
            <small>{p.label.slice(0, 1)}</small>
            <small>{p.ganShiShen}</small>
            <Gz text={p.gan} hint={`bz-gan|${p.gan}|${p.label}/${p.ganShiShen === '日主' ? '' : p.ganShiShen}`} />
            <Gz text={p.zhi} hint={`bz-zhi|${p.zhi}|${p.label}`} />
          </div>
        ))}
      </div>

      <h3 className="chart-h">大运 <small>{c.startYun}</small></h3>
      <div className="dayun" data-hscroll ref={ref}>
        {c.daYun.map((d) => (
          <button type="button" key={d.startYear} className={d === yun ? 'now' : ''} data-year={d.startYear} data-hint={`bz-dayun|${d.ganZhi}|${d.shiShen}|${d === yun ? 'now' : ''}`}>
            <small>{d.shiShen}</small>
            <Gz text={d.ganZhi} className="g" />
            <small>{d.startYear}</small>
            <small>{d.startAge}岁</small>
          </button>
        ))}
      </div>

      <YearStrip year={c.year} birthYear={birthYear} onPick={onYear} />

      <h3 className="chart-h">{c.year} 年流月</h3>
      <div className="liuyue">
        {c.liuYue.map((m, k) => (
          <button type="button" key={m.ganZhi + m.start} className={k === nowMonth ? 'now' : ''} data-hint={`bz-yue|${m.ganZhi}|${m.shiShen}|${m.jie}`}>
            <Gz text={m.ganZhi} className="g" />
            <small>{m.jie} {m.start}</small>
            <small>{m.shiShen}</small>
            {monthTags(c, m).map((t) => <em key={t} className="yue-tag">{t}</em>)}
          </button>
        ))}
      </div>
    </div>
  );
}
