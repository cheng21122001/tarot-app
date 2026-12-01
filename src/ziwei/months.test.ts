import { describe, expect, it } from 'vitest';
import { ziweiMonths } from './months';

const ms = ziweiMonths({ birthday: '2000-8-16', birthdayType: 'solar', isLeapMonth: false, birthTime: 2, gender: '女' }, 2026);

describe('紫微流月', () => {
  it('十二个月，正月初一在公历 2/17', () => {
    expect(ms).toHaveLength(12);
    expect(ms[0].start).toBe('2/17');
  });
  it('正月宫干庚，四化 太阳武曲太阴天同', () => {
    expect(ms[0].stem).toBe('庚');
    expect(ms[0].mutagens.map((x) => x.star)).toEqual(['太阳', '武曲', '太阴', '天同']);
  });
  it('批注最多两条，关系第一条是流月命宫', () => {
    for (const m of ms) {
      expect(m.tags.length).toBeLessThanOrEqual(2);
      expect(m.relations.some((r) => r.title.startsWith('流月命宫在本命'))).toBe(true);
    }
  });
});
