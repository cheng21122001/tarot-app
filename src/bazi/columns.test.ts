import { describe, expect, it } from 'vitest';
import { buildChart } from './chart';
import { daysOf, HIDDEN, natalColumns, stageOf, weights } from './columns';
import { shaOf, shenShaText } from './shensha';

const c = buildChart({ calendar: 'solar', date: '2000-08-16', leapMonth: false, time: '04:30', gender: 'female' }, 2026)!;

describe('对齐大表的列', () => {
  it('藏干、地势和排盘库一致', () => {
    for (const p of c.pillars) {
      expect([...HIDDEN[p.zhi]]).toEqual(p.hidden.map((h) => h.gan));
      expect(stageOf(c.pillars[2].gan, p.zhi)).toBe(p.diShi);
    }
  });
  it('阴干逆数：乙在午长生、在寅帝旺；戊在寅长生', () => {
    expect(stageOf('乙', '午')).toBe('长生');
    expect(stageOf('乙', '寅')).toBe('帝旺');
    expect(stageOf('戊', '寅')).toBe('长生');
  });
  it('列出来的神煞都有说明', () => {
    for (const x of natalColumns(c).flatMap((k) => k.sha)) expect(shenShaText(x), x).toBeTruthy();
    for (const g of ['丙午', '庚子', '癸亥', '丁巳']) for (const x of shaOf(c, g)) expect(shenShaText(x.name), x.name).toBeTruthy();
  });
});

describe('流日', () => {
  it('十二个月的日子首尾相接，合起来是一整年', () => {
    const all = Array.from({ length: 12 }, (_, k) => daysOf(c, k)).flat();
    expect(all.length).toBeGreaterThanOrEqual(364);
    expect(all.length).toBeLessThanOrEqual(366);
    expect(new Set(all.map((d) => d.date.toDateString())).size).toBe(all.length);
  });
  it('2026-12-15 是癸亥日，在子月', () => {
    expect(daysOf(c, 10).find((d) => d.label === '12/15')?.gz).toBe('癸亥');
  });
});

it('占比加起来约等于 100', () => {
  const w = weights(c);
  const near = (n: number) => expect(Math.abs(n - 100)).toBeLessThanOrEqual(3);
  near(Object.values(w.wuXing).reduce((a, b) => a + b, 0));
  near(w.shiShen.reduce((a, b) => a + b.pct, 0));
  expect(w.shiShen).toHaveLength(10);
});
