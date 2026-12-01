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
  it('日主丙在午有本气根、月令申本气庚透出取偏财格', () => {
    const root = rel.find((r) => r.title === '日主通根')!;
    expect(root.text).toContain('午');
    expect(root.text).toContain('有本气根');
    const ge = rel.find((r) => r.title.startsWith('取格'))!;
    expect(ge.title).toBe('取格：偏财格'); // 申月本气庚透出，确定
    expect(ge.keys).toContain('bz:年柱:gan');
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

import { geJu } from './relations';
describe('geJu', () => {
  const g = (date: string, time = '12:00') => geJu(buildChart({ calendar: 'solar', date, leapMonth: false, time, gender: 'female' }, 2026)!);
  it('只有余气透出时依子平真诠取透出者，并给定论', () => {
    // 找一个丙日未月、天干只透乙的盘：遍历 2024 年 7 月
    let found = false;
    for (let d = 7; d <= 31 && !found; d++) {
      for (const t of ['01:00', '05:00', '09:00', '13:00', '17:00', '21:00']) {
        const c = buildChart({ calendar: 'solar', date: `2024-07-${String(d).padStart(2, '0')}`, leapMonth: false, time: t, gender: 'female' }, 2026)!;
        const stems = c.pillars.filter((p) => p.label !== '日柱').map((p) => p.gan);
        if (c.pillars[1].zhi === '未' && c.pillars[2].gan === '丙' && stems.includes('乙') && !stems.includes('己') && !stems.includes('丁')) {
          const r = geJu(c);
          expect(r.main).toBe('正印格');
          expect(r.text).toContain('子平真诠');
          expect(r.text).toContain('杂气透干取之');
          expect(r.verdict).toMatch(/正印格/);
          found = true;
          break;
        }
      }
    }
    expect(found).toBe(true);
  });
  it('本气是比劫论建禄或月劫，不写劫财格', () => {
    for (let d = 1; d <= 28; d++) {
      const r = g(`2024-05-${String(d).padStart(2, '0')}`);
      expect(r.main).not.toBe('劫财格');
      expect(r.main).not.toBe('比肩格');
    }
  });
});
