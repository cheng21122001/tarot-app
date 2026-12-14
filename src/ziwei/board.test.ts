import { describe, expect, it } from 'vitest';
import { sanFangOf, ziweiBoard } from './board';
import type { ZiweiInput } from './input';

const INPUT: ZiweiInput = { birthday: '2000-8-16', birthdayType: 'solar', isLeapMonth: false, birthTime: 2, gender: '女' };

describe('自排紫微盘', () => {
  const b = ziweiBoard(INPUT, new Date(2026, 5, 1));
  it('十二宫各占一格，不重叠，也不压中宫', () => {
    const cells = new Set(b.palaces.map((p) => `${p.row},${p.col}`));
    expect(cells.size).toBe(12);
    for (const p of b.palaces) expect([1, 4].includes(p.row) || [1, 4].includes(p.col)).toBe(true);
  });
  it('十四主星齐全，四化各一', () => {
    expect(b.palaces.flatMap((p) => p.majors)).toHaveLength(14);
    const mut = b.palaces.flatMap((p) => [...p.majors, ...p.minors]).map((s) => s.mutagen).filter(Boolean);
    expect([...mut].sort()).toEqual([...'禄权科忌'].sort());
  });
  it('流年命宫落在流年地支那一宫（丙午年在午）', () => {
    expect(b.palaces.find((p) => p.name === b.yearly)?.branch).toBe('午');
  });
  it('大限的岁数包含当年虚岁', () => {
    const p = b.palaces.find((x) => x.name === b.decade)!;
    expect(p.range[0]).toBeLessThanOrEqual(27);
    expect(p.range[1]).toBeGreaterThanOrEqual(27);
  });
  it('三方四正绕回十二宫', () => expect(sanFangOf(10)).toEqual([2, 6, 4]));
});
