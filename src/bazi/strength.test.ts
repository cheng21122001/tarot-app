import { describe, expect, it } from 'vitest';
import { buildChart } from './chart';
import { riZhuStrength, xiJiOf } from './strength';

describe('身强弱与喜忌', () => {
  it('甲申 辛未 丙午 乙未：丙火失令偏弱，喜木火，夏月需水调候', () => {
    const c = buildChart({ calendar: 'solar', date: '2004-07-26', leapMonth: false, time: '13:30', gender: 'female' }, 2026)!;
    expect(c.pillars.map((p) => p.gan + p.zhi).join(' ')).toBe('甲申 辛未 丙午 乙未');
    const s = riZhuStrength(c);
    expect(s.level).toBe('偏弱');
    expect(s.deLing).toBe(false);
    expect(s.xi.map((x) => x.wx)).toEqual(['木', '火']);
    expect(s.ji.map((x) => x.wx)).toEqual(['土', '金', '水']);
    expect(s.tiaoHou).toContain('丙生未月调候取壬、庚');
    expect(s.tiaoHou).toContain('以调候为先');
  });
  it('只给强或弱，不给中和', () => {
    for (let d = 1; d <= 28; d++) {
      const c = buildChart({ calendar: 'solar', date: `2001-03-${String(d).padStart(2, '0')}`, leapMonth: false, time: '08:00', gender: 'male' }, 2026)!;
      expect(['身强', '偏强', '偏弱', '身弱']).toContain(riZhuStrength(c).level);
    }
  });
});

describe('用神与运岁喜忌', () => {
  const c = buildChart({ calendar: 'solar', date: '2004-07-26', leapMonth: false, time: '13:30', gender: 'female' }, 2026)!;
  const s = riZhuStrength(c);
  it('甲申 辛未 丙午 乙未 用印（木），有根但受辛克', () => {
    expect(s.yong).toMatchObject({ wx: '木', role: '印', status: '用神有根但受制' });
  });
  it('木火运为喜，金水运为忌', () => {
    expect(xiJiOf(s, '甲寅')).toBe('喜');
    expect(xiJiOf(s, '丙午')).toBe('喜');
    expect(xiJiOf(s, '庚申')).toBe('忌');
    expect(xiJiOf(s, '壬子')).toBe('忌');
  });
});
