import { describe, expect, it } from 'vitest';
import type { BirthInfo } from '../domain/types';
import { toZiweiInput } from '../ziwei/input';
import { buildChart } from './chart';
import { trueSolar } from './suntime';

const at = (lon: number, tz = 'Asia/Shanghai') => ({ name: '', lat: 35, lon, tz });
const base: BirthInfo = { calendar: 'solar', date: '2000-02-11', leapMonth: false, time: '12:00', gender: 'female' };

describe('真太阳时', () => {
  it('东经 120 度只剩时差：2 月中约慢 14 分，11 月初约快 16 分', () => {
    expect(Math.abs(trueSolar({ y: 2000, m: 2, d: 11, h: 12, mi: 0 }, at(120))!.diff + 14)).toBeLessThanOrEqual(1);
    expect(Math.abs(trueSolar({ y: 2000, m: 11, d: 3, h: 12, mi: 0 }, at(120))!.diff - 16)).toBeLessThanOrEqual(1);
  });
  it('往西每度慢 4 分钟，会跨到前一天', () => {
    const t = trueSolar({ y: 2000, m: 2, d: 11, h: 0, mi: 30 }, at(90))!;
    expect(Math.abs(t.diff + 134)).toBeLessThanOrEqual(1);
    expect([t.d, t.h]).toEqual([10, 22]);
  });
  it('1988 年夏天扣掉夏令时', () => {
    const t = trueSolar({ y: 1988, m: 7, d: 1, h: 12, mi: 0 }, at(120))!;
    expect(t.dst).toBe(true);
    expect(Math.abs(t.diff + 64)).toBeLessThanOrEqual(1);
    expect(trueSolar({ y: 2000, m: 7, d: 1, h: 12, mi: 0 }, at(120))!.dst).toBe(false);
  });
  it('勾了才改时柱，紫微一起改', () => {
    const b = { ...base, place: at(90) };
    expect(buildChart(b, 2026)!.pillars[3].zhi).toBe('午');
    expect(buildChart({ ...b, trueSolar: true }, 2026)!.pillars[3].zhi).toBe('巳');
    expect(toZiweiInput(b)!.birthTime).toBe(6);
    expect(toZiweiInput({ ...b, trueSolar: true })!.birthTime).toBe(5);
    expect(buildChart({ ...base, trueSolar: true }, 2026)!.pillars[3].zhi).toBe('午'); // 没出生地就按钟表
  });
  it('23 点换日：日柱变，时柱不变', () => {
    const b = { ...base, time: '23:30' };
    const [a, n] = [buildChart(b, 2026)!, buildChart({ ...b, ziNext: true }, 2026)!];
    const next = buildChart({ ...base, date: '2000-02-12' }, 2026)!;
    expect(n.pillars[2].gan + n.pillars[2].zhi).toBe(next.pillars[2].gan + next.pillars[2].zhi);
    expect(a.pillars[2].gan).not.toBe(n.pillars[2].gan);
    expect(a.pillars[3].gan).toBe(n.pillars[3].gan);
  });
});
