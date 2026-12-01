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

import { comboOf } from '../hints/ziwei';
import { ziweiDecades, ziweiYear } from './months';
describe('紫微大限与流年', () => {
  const input = { birthday: '2000-8-16', birthdayType: 'solar' as const, isLeapMonth: false, birthTime: 2, gender: '女' as const };
  it('十二步大限，2026 年虚岁 27 只有一步是当前', () => {
    const ds = ziweiDecades(input, 2026);
    expect(ds).toHaveLength(12);
    expect(ds.filter((d) => d.current)).toHaveLength(1);
    expect(ds[0].range[0]).toBeLessThan(ds[1].range[0]);
  });
  it('2026 流年丙干，四化 天同天机文昌廉贞', () => {
    const y = ziweiYear(input, new Date(2026, 6, 1));
    expect(y.stem).toBe('丙');
    expect(y.mutagens.map((x) => x.star)).toEqual(['天同', '天机', '文昌', '廉贞']);
  });
  it('双星组合顺序无关', () => {
    expect(comboOf('七杀', '紫微')).toBe(comboOf('紫微', '七杀'));
    expect(comboOf('紫微', '天机')).toBeUndefined();
  });
});
