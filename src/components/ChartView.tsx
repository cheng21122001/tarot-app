import { useMemo, useState } from 'react';
import type { BaziChart } from '../bazi/chart';
import { columnOf, daysOf, natalColumns, shortSs, wuXingRank, zhiSs } from '../bazi/columns';
import { wxKey } from '../bazi/chart';
import { monthTags } from '../bazi/months';
import { riZhuStrength } from '../bazi/strength';
import { PILLAR, SHI_SHEN } from '../hints/bazi';
import { currentMonthIndex, yearGanZhi } from '../lib/months';
import { RelationItems } from './HintCard';
import { PeriodGrid } from './PeriodGrid';
import { PillarTable } from './PillarTable';
import { ShiShenBars, WuXingRing } from './WuXingRing';
import './chart.css';

// 本命：四柱大表、基本信息、五行生克图、十神占比、逐个位置的说明。
export function ChartView({ chart: c }: { chart: BaziChart }) {
  const cols = useMemo(() => natalColumns(c), [c]);
  // 年干、年支……逐个位置：是什么十神，这个十神和这一柱各看什么
  const spots = cols.flatMap((k) => {
    const pos = k.label[0];
    const item = (part: '干' | '支', ss: string, ch: string) => ({ title: `${pos}${part}${ch} · ${ss}`, text: `${SHI_SHEN[ss]}${PILLAR[k.label]}` });
    return [...(k.label === '日柱' ? [] : [item('干', k.star, k.gz[0])]), item('支', k.hidden[0].ss, k.gz[1])];
  });
  return (
    <div className="chart">
      <PillarTable cols={cols} />
      <dl className="facts">
        <div data-hint="bz-fact|日主"><dt>日主</dt><dd>{c.dayMaster}</dd></div>
        <div data-hint="bz-fact|月令"><dt>月令</dt><dd>{c.yueLing.slice(0, 1)} {c.yueLing.slice(3)}</dd></div>
        <div data-hint="bz-fact|空亡"><dt>空亡</dt><dd>{c.kongWang}</dd></div>
        <div data-hint="bz-fact|胎元"><dt>胎元</dt><dd>{c.taiYuan}</dd></div>
        {c.mingGong && <div data-hint="bz-fact|命宫"><dt>命宫</dt><dd>{c.mingGong}</dd></div>}
        <div data-hint="bz-fact|起运"><dt>起运</dt><dd>{c.startYun.replace('起运', '')}</dd></div>
      </dl>

      <div className="sec-pair">
      <section className="sec">
        <h3>五行 <span>日主{riZhuStrength(c).level}</span></h3>
        <WuXingSummary chart={c} />
        <WuXingRing chart={c} />
      </section>
      <section className="sec">
        <h3>十神占比 <span>含藏干，月令加重</span></h3>
        <ShiShenBars chart={c} />
      </section>
      </div>
      <section className="sec" onClick={(e) => e.stopPropagation()}>
        <h3>逐个位置 <span>地支按本气论</span></h3>
        <RelationItems items={spots} />
      </section>
    </div>
  );
}

const WX_CLASS: Record<string, string> = { 木: 'wood', 火: 'fire', 土: 'earth', 金: 'metal', 水: 'water' };

// 日主属什么、全盘哪种五行最旺，分成两行各看各的。
function WuXingSummary({ chart: c }: { chart: BaziChart }) {
  const rows = wuXingRank(c);
  const me = c.pillars[2].gan;
  const yang = '甲丙戊庚壬'.includes(me);
  const tops = rows.filter((r) => r.top);
  const none = rows.filter((r) => r.count === 0);
  return (
    <dl className="wxsum">
      <div data-hint="bz-fact|日主">
        <dt>日主</dt>
        <dd><b className={`wx-${wxKey(me)}`}>{me}{c.dayMaster[1]}</b><span>{yang ? '阳' : '阴'}{c.dayMaster[1]}，代表命主自己</span></dd>
      </div>
      <div data-hint="bz-fact|全盘五行">
        <dt>全盘</dt>
        <dd>
          <span className="rank">
            {rows.map((r) => (
              <span key={r.wx} className={r.top ? 'top' : r.pct === 0 ? 'zero' : ''}>
                <b className={r.top ? `wx-${WX_CLASS[r.wx]}` : ''}>{r.wx}</b>{r.pct}%<small>{r.count}字</small>
              </span>
            ))}
          </span>
          <span>{tops.map((r) => r.wx).join('、')}势力最大{none.length ? `；${none.map((r) => r.wx).join('、')}在八个字面上没有${none.some((r) => r.pct > 0) ? '，只藏在地支里' : ''}` : ''}</span>
        </dd>
      </div>
    </dl>
  );
}

// 岁运：四柱、大运、流年、流月、流日八列并排，下面逐级选。
export function LuckView({ chart: c, birthYear, onYear }: { chart: BaziChart; birthYear: number; onYear: (y: number) => void }) {
  const day = c.pillars[2].gan;
  const now = new Date();
  const thisYear = now.getFullYear();
  const nowMonth = currentMonthIndex(c.liuYue.map((m) => m.start), c.year, now);
  const todayText = `${now.getMonth() + 1}/${now.getDate()}`;

  // 选了哪个月、哪一天；没选过时落在今天，不是今年就落在第一个月第一天。换年份就重新来。
  const [pick, setPick] = useState<{ year: number; month: number; day: number | null } | null>(null);
  const cur = pick?.year === c.year ? pick : null;
  const month = cur?.month ?? Math.max(nowMonth, 0);
  const days = useMemo(() => daysOf(c, month), [c.year, month]);
  const todayIdx = month === nowMonth ? days.findIndex((d) => d.label === todayText) : -1;
  const dayIdx = cur?.day ?? Math.max(todayIdx, 0);

  const yun = c.currentDaYun;
  const firstYun = c.daYun[0].startYear;
  const hasXiao = firstYun > birthYear;
  const yuns = hasXiao ? c.daYun.slice(0, 9) : c.daYun.slice(0, 10);
  // 这步大运里的流年；还没起运就列出生到起运前
  const [from, to] = yun ? [yun.startYear, yun.endYear] : c.year < firstYun ? [birthYear, firstYun - 1] : [c.year, c.year + 9];
  const years = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const side = (gz: string): [string, string] => [shortSs(day, gz[0]), zhiSs(day, gz[1])];

  const cols = [
    ...natalColumns(c),
    columnOf(c, yun ? '大运' : '小运', yun?.ganZhi ?? c.xiaoYun[c.year] ?? ''),
    columnOf(c, '流年', c.liuNian.ganZhi),
    columnOf(c, '流月', c.liuYue[month].ganZhi),
    columnOf(c, '流日', days[dayIdx]?.gz ?? ''),
  ];

  return (
    <div className="chart">
      <PillarTable cols={cols} split={c.pillars.length} />
      <div onClick={(e) => e.stopPropagation()}>
        <PeriodGrid
          title="大运"
          extra={`${c.startYunDate} 起运`}
          cols={10}
          items={[
            ...(hasXiao ? [{ key: 'xiao', top: ['1岁', String(birthYear)], main: '小运', on: !yun && c.year < firstYun }] : []),
            ...yuns.map((d) => ({ key: d.startYear, top: [`${d.startAge}岁`, String(d.startYear)], main: d.ganZhi, side: side(d.ganZhi), on: d === yun })),
          ]}
          onPick={(i) => {
            const d = hasXiao ? yuns[i - 1] : yuns[i];
            onYear(d ? d.startYear : birthYear);
          }}
        />
        <PeriodGrid
          title="流年"
          extra={c.year !== thisYear ? <button type="button" className="link" onClick={() => onYear(thisYear)}>回到今年</button> : c.timeKnown ? '最下一行是小运' : undefined}
          cols={10}
          items={years.map((y) => {
            const gz = yearGanZhi(y);
            return { key: y, top: [`${y - birthYear + 1}岁`, String(y)], main: gz, side: side(gz), foot: c.xiaoYun[y] ? [c.xiaoYun[y]] : [], on: y === c.year, today: y === thisYear };
          })}
          onPick={(i) => onYear(years[i])}
        />
      </div>
      <PeriodGrid
        title="流月"
        extra={<button type="button" className="link" data-hint={`bz-yue|${c.liuYue[month].ganZhi}|${c.liuYue[month].shiShen}|${c.liuYue[month].jie}`}>{c.liuYue[month].ganZhi}月和四柱的冲合</button>}
        cols={6}
        wide={12}
        items={c.liuYue.map((m, k) => ({ key: m.start, top: [m.jie, m.start], main: m.ganZhi, side: side(m.ganZhi), tags: monthTags(c, m), on: k === month, today: k === nowMonth }))}
        onPick={(k) => setPick({ year: c.year, month: k, day: null })}
      />
      <div onClick={(e) => e.stopPropagation()}>
        <PeriodGrid
          title="流日"
          cols={10}
          wide={15}
          items={days.map((d, i) => ({ key: d.label, top: [d.label], main: d.gz, side: side(d.gz), on: i === dayIdx, today: i === todayIdx }))}
          onPick={(i) => setPick({ year: c.year, month, day: i })}
        />
      </div>
    </div>
  );
}
