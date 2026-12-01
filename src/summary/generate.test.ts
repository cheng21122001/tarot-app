import { describe, expect, it } from 'vitest';
import { buildChart } from '../bazi/chart';
import { buildVedicChart } from '../vedic/chart';
import { toZiweiInput } from '../ziwei/input';
import { draftSummary } from './generate';

const birth = { calendar: 'solar' as const, date: '2000-08-16', leapMonth: false, time: '04:30', gender: 'female' as const, place: { name: '成都', lat: 30.66, lon: 104.07, tz: 'Asia/Shanghai' } };

describe('draftSummary', () => {
  const s = draftSummary({ bazi: buildChart(birth, 2026), ziwei: toZiweiInput(birth), vedic: buildVedicChart(birth, 2026) });
  it('三段都有', () => {
    expect(s).toContain('【八字】丙火日主，生于申月');
    expect(s).toContain('【紫微】命宫');
    expect(s).toContain('【吠陀】上升');
  });
  it('申月本气庚透出取偏财格', () => {
    expect(s).toContain('月令本气庚透出，取偏财格');
  });
  it('时辰不详只写八字', () => {
    const b = { ...birth, time: null, place: null };
    const t = draftSummary({ bazi: buildChart(b, 2026), ziwei: toZiweiInput(b), vedic: null });
    expect(t.startsWith('【八字】')).toBe(true);
    expect(t).not.toContain('【紫微】');
  });
});
