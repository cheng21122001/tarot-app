import { describe, expect, it } from 'vitest';
import { buildVedicChart } from './chart';
import { sunMonths } from './months';

const c = buildVedicChart({ calendar: 'solar', date: '2000-08-16', leapMonth: false, time: '04:30', gender: 'female', place: { name: '成都', lat: 30.66, lon: 104.07, tz: 'Asia/Shanghai' } }, 2026)!;

describe('吠陀太阳月', () => {
  const ms = sunMonths(c);
  it('每个月都有过宫说明', () => {
    expect(ms.length).toBeGreaterThanOrEqual(12);
    for (const m of ms) expect(m.relations[0].title).toMatch(/太阳回归|太阳过第\d+宫/);
  });
  it('太阳回归在本命太阳星座', () => {
    const sun = c.planets.find((p) => p.id === 'sun')!.sign;
    expect(ms.find((m) => m.sign === sun)!.tags).toContain('太阳回归');
  });
});
