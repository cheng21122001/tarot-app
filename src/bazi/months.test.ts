import { describe, expect, it } from 'vitest';
import { buildChart } from './chart';
import { monthRelations, monthTags } from './months';

const c = buildChart({ calendar: 'solar', date: '2000-08-16', leapMonth: false, time: '04:30', gender: 'female' }, 2026)!; // 日柱丙午

describe('流月批注', () => {
  it('子月冲日支午', () => {
    const zi = c.liuYue.find((m) => m.ganZhi[1] === '子')!;
    expect(monthTags(c, zi)).toContain('冲日支');
    expect(monthRelations(c, zi)[0].keys).toContain('bz:日柱:zhi');
  });
  it('批注最多两条', () => {
    for (const m of c.liuYue) expect(monthTags(c, m).length).toBeLessThanOrEqual(2);
  });
});
