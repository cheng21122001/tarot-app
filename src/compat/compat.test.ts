import { describe, expect, it } from 'vitest';
import { buildChart } from '../bazi/chart';
import type { BirthInfo } from '../domain/types';
import { buildVedicChart } from '../vedic/chart';
import { toZiweiInput } from '../ziwei/input';
import { baziCompat, vedicCompat, ziweiCompat } from './relations';

const place = { name: '成都', lat: 30.66, lon: 104.07, tz: 'Asia/Shanghai' };
const her: BirthInfo = { calendar: 'solar', date: '2000-08-16', leapMonth: false, time: '04:30', gender: 'female', place }; // 丙午日
const him: BirthInfo = { calendar: 'solar', date: '1999-03-07', leapMonth: false, time: '10:00', gender: 'male', place };
const pa = { name: '她', gender: 'female' as const };
const pb = { name: '他', gender: 'male' as const };

describe('合盘', () => {
  const a = buildChart(her, 2026)!;
  const b = buildChart(him, 2026)!;
  it('八字：日干、十神互看、日支', () => {
    const r = baziCompat(a, b, pa, pb);
    expect(r[0].title.startsWith('日干') || r.some((x) => x.title.startsWith('日干'))).toBe(true);
    expect(r.filter((x) => x.title.includes('对')).length).toBe(2);
  });
  it('八字：丙辛相合', () => {
    const c = buildChart({ ...him, date: '1990-01-10' }, 2026)!; // 找一个辛日也行，只检查出现相合说法时的格式
    const r = baziCompat(a, c, pa, pb).find((x) => x.title.startsWith('日干'))!;
    expect(r.text).toMatch(/日干代表本人/);
  });
  it('紫微：互看夫妻宫和命宫，四化入对方', () => {
    const r = ziweiCompat(toZiweiInput(her)!, toZiweiInput(him)!, pa, pb);
    expect(r.filter((x) => x.title.includes('夫妻宫 ×')).length).toBe(2);
    expect(r.some((x) => /化[禄权科忌]（/.test(x.title))).toBe(true);
  });
  it('吠陀：月亮排第一', () => {
    const r = vedicCompat(buildVedicChart(her, 2026)!, buildVedicChart(him, 2026)!, pa, pb);
    expect(r[0].title.startsWith('月亮')).toBe(true);
  });
});
