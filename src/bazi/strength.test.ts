import { describe, expect, it } from 'vitest';
import { buildChart } from './chart';
import { riZhuStrength } from './strength';

describe('身强弱与喜忌', () => {
  it('甲申 辛未 丙午 乙未：未月火有余气、午根、甲乙印透，偏强；喜土金水，调候壬庚正好也是喜神', () => {
    const c = buildChart({ calendar: 'solar', date: '2004-07-26', leapMonth: false, time: '13:30', gender: 'female' }, 2026)!;
    expect(c.pillars.map((p) => p.gan + p.zhi).join(' ')).toBe('甲申 辛未 丙午 乙未');
    const s = riZhuStrength(c);
    expect(s.level).toBe('偏强');
    expect(s.deLing).toBe(true);
    expect(s.xi.map((x) => x.wx)).toEqual(['土', '金', '水']);
    expect(s.ji.map((x) => x.wx)).toEqual(['木', '火']);
    expect(s.tiaoHou).toContain('丙生未月调候取壬、庚');
    expect(s.tiaoHou).not.toContain('和扶抑的方向相反');
  });
  it('只给强或弱，不给中和', () => {
    for (let d = 1; d <= 28; d++) {
      const c = buildChart({ calendar: 'solar', date: `2001-03-${String(d).padStart(2, '0')}`, leapMonth: false, time: '08:00', gender: 'male' }, 2026)!;
      expect(['身强', '偏强', '偏弱', '身弱']).toContain(riZhuStrength(c).level);
    }
  });
});

describe('用神', () => {
  const c = buildChart({ calendar: 'solar', date: '2004-07-26', leapMonth: false, time: '13:30', gender: 'female' }, 2026)!;
  const s = riZhuStrength(c);
  it('甲申 辛未 丙午 乙未 身强印多，用财（金）', () => {
    expect(s.yong).toMatchObject({ wx: '金', role: '财' });
  });
});
