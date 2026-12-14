import { useMemo } from 'react';
import { birthSolar, buildChart } from '../bazi/chart';
import { shortSs, zhiSs } from '../bazi/columns';
import type { BirthInfo } from '../domain/types';
import { ascendant, isValidTimeZone, localToUtc } from '../vedic/astro';
import { SIGNS } from '../vedic/chart';
import { PeriodGrid } from './PeriodGrid';

const ZHI = [...'子丑寅卯辰巳午未申酉戌亥'];
// 每个时辰取正中间的整点代表；子时取 0 点半，算当天的早子时。
export const hourOf = (i: number) => (i === 0 ? '00:30' : `${String(i * 2).padStart(2, '0')}:00`);
// 试的是时辰本身，不再换算真太阳时。
export const withHour = (b: BirthInfo, i: number): BirthInfo => ({ ...b, time: hourOf(i), trueSolar: false, ziNext: false });

// 试时辰：十二个时辰的时柱并排，点一个，下面三套盘都换成这个时辰；资料不会被改。
export function TimeTry({ birth, tried, onTry, onUse, onClose }: { birth: BirthInfo; tried: number | null; onTry: (i: number) => void; onUse: () => void; onClose: () => void }) {
  const year = new Date().getFullYear();
  const now = buildChart(birth, year);
  const own = birth.time && now ? ZHI.indexOf(now.pillars[3].zhi) : -1;
  const items = useMemo(() => {
    const s = birthSolar(birth);
    const p = birth.place;
    return ZHI.map((z, i) => {
      const c = buildChart(withHour(birth, i), year);
      const t = c?.pillars[3];
      const day = c?.pillars[2].gan ?? '';
      const [h, mi] = hourOf(i).split(':').map(Number);
      const asc = s && p && isValidTimeZone(p.tz) ? SIGNS[Math.floor(ascendant(localToUtc(s.y, s.m, s.d, h, mi, p.tz), p.lat, p.lon) / 30)] : '';
      return {
        key: z,
        top: [`${z}时`, i === 0 ? '0–1点' : `${i * 2 - 1}–${i * 2 + 1}点`],
        main: t ? t.gan + t.zhi : '',
        side: (t ? [shortSs(day, t.gan), zhiSs(day, t.zhi)] : ['', '']) as [string, string],
        foot: asc ? [asc] : [],
      };
    });
  }, [JSON.stringify(birth)]);
  const on = tried ?? own;
  return (
    <section className="time-try">
      <PeriodGrid
        title="时柱"
        extra={birth.place ? '最下一行是吠陀上升星座，按时辰正中算' : '点一个时辰，下面的盘跟着换'}
        cols={6}
        wide={12}
        items={items.map((x, i) => ({ ...x, on: i === on, today: i === own }))}
        onPick={onTry}
      />
      <div className="time-try-foot">
        <span>{tried === null ? (own < 0 ? '时辰不详，点一个试试。' : `现在是${ZHI[own]}时。`) : `正在试看${ZHI[tried]}时，资料没有改。`}</span>
        {tried !== null && tried !== own && <button type="button" className="link" onClick={onUse}>就用{ZHI[tried]}时</button>}
        <button type="button" className="link" onClick={onClose}>{tried === null ? '收起' : '退出试看'}</button>
      </div>
    </section>
  );
}
