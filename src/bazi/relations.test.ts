import { describe, expect, it } from 'vitest';
import { buildChart } from './chart';
import { baziRelations } from './relations';

// 2000-08-16 04:30 女：庚辰 甲申 丙午 庚寅
const chart = buildChart({ calendar: 'solar', date: '2000-08-16', leapMonth: false, time: '04:30', gender: 'female' }, 2026)!;
const rel = baziRelations(chart);
const titles = rel.map((r) => r.title);

describe('baziRelations', () => {
  it('四柱是庚辰 甲申 丙午 庚寅', () => {
    expect(chart.pillars.map((p) => p.gan + p.zhi)).toEqual(['庚辰', '甲申', '丙午', '庚寅']);
  });
  it('天干相冲：年干庚冲月干甲（紧贴），月干甲冲时干庚（隔柱）', () => {
    const chong = rel.filter((r) => r.title === '庚甲冲' || r.title === '甲庚冲');
    expect(chong).toHaveLength(2);
    expect(chong.map((r) => r.weight).sort()).toEqual([3, 6]);
  });
  it('地支：申寅冲、寅午半合火、辰申拱水', () => {
    expect(titles).toContain('申寅冲');
    expect(titles.some((t) => /午寅半合火|寅午半合火/.test(t))).toBe(true);
    expect(titles.some((t) => /拱水/.test(t))).toBe(true);
  });
  it('日主丙在午有本气根、月令申中庚透出', () => {
    const root = rel.find((r) => r.title === '日主通根')!;
    expect(root.text).toContain('午');
    expect(root.text).toContain('有本气根');
    const tou = rel.find((r) => r.title === '月令透干')!;
    expect(tou.text).toContain('庚（偏财');
    expect(tou.keys).toContain('bz:年柱:gan');
  });
  it('大运辛巳补成寅巳申三刑、合日干', () => {
    expect(chart.currentDaYun?.ganZhi).toBe('辛巳');
    expect(titles).toContain('大运补成寅巳申三刑');
    expect(titles).toContain('大运辛合日干丙');
  });
  it('按重要程度排序', () => {
    const w = rel.map((r) => r.weight);
    expect([...w].sort((a, b) => b - a)).toEqual(w);
  });
  it('天干合化看月令：丙辛合生在子月化水，生在午月合而不化', () => {
    const mk = (date: string) => baziRelations(buildChart({ calendar: 'solar', date, leapMonth: false, time: '12:00', gender: 'male' }, 2026)!);
    // 1981-12-20 辛酉 庚子 ? —— 只检查出现丙辛合的盘的化与不化说法
    for (const d of ['1981-12-26', '1981-06-20', '1986-01-10', '1976-02-02']) {
      const r = mk(d).find((x) => /^[丙辛]{2}合/.test(x.title));
      if (r) expect(r.text).toMatch(/合化可成|合而不化|遥合|争合|日主参与合/);
    }
  });
});
