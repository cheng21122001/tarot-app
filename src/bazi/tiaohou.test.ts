import { describe, expect, it } from 'vitest';
import { buildChart } from './chart';
import { tiaoHou } from './tiaohou';

describe('调候', () => {
  it('甲申 辛未 丙午 乙未：丙生未月取壬庚，都不见', () => {
    const c = buildChart({ calendar: 'solar', date: '2004-07-26', leapMonth: false, time: '13:30', gender: 'female' }, 2026)!;
    const t = tiaoHou(c);
    expect(t.gans).toEqual(['壬', '庚']);
    expect(t.text).toContain('申'); // 庚藏于年支申
  });
  it('庚辰 甲申 丙午 庚寅：丙生申月取壬戊，戊藏于辰寅', () => {
    const c = buildChart({ calendar: 'solar', date: '2000-08-16', leapMonth: false, time: '04:30', gender: 'female' }, 2026)!;
    const t = tiaoHou(c);
    expect(t.gans).toEqual(['壬', '戊']);
    expect(t.found.find((f) => f.gan === '戊')?.tou).toBe(false);
  });
});
