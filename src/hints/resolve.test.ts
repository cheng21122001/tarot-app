import { astro } from 'iztro';
import { describe, expect, it } from 'vitest';
import { buildChart } from '../bazi/chart';
import { DI_SHI, SHI_SHEN } from './bazi';
import { lookup } from './resolve';
import { ADJ, BRIGHTNESS, GROUPS, horoStar, MAJOR, MINOR, PALACES } from './ziwei';

describe('八字解释', () => {
  const chart = buildChart({ calendar: 'solar', date: '2000-08-16', leapMonth: false, time: '04:30', gender: 'female' }, 2026)!;
  it('盘上出现的十神、星运都有解释', () => {
    for (const p of chart.pillars) {
      expect(SHI_SHEN[p.ganShiShen], p.ganShiShen).toBeTruthy();
      for (const h of p.hidden) expect(SHI_SHEN[h.shiShen], h.shiShen).toBeTruthy();
      expect(DI_SHI[p.diShi], p.diShi).toBeTruthy();
    }
  });
  it('天干带十神和柱位', () => {
    const h = lookup('bz-gan|甲|月柱/偏印')!;
    expect(h.title).toBe('甲 · 偏印');
    expect(h.lines).toHaveLength(3);
    expect(lookup('bz-gan|丙|日柱/')!.title).toBe('丙 · 日主');
  });
  it('日支提示配偶宫', () => {
    expect(lookup('bz-zhi|午|日柱')!.lines.join('')).toContain('配偶宫');
  });
  it('未知的字返回 null，不弹空卡片', () => {
    expect(lookup('bz-ss|不存在')).toBeNull();
    expect(lookup('nope|x')).toBeNull();
  });
});

describe('吠陀解释', () => {
  it('简称、星座、宫位都能查', () => {
    const h = lookup('vd-planet|木|射手/9')!;
    expect(h.title).toBe('木星');
    expect(h.lines).toHaveLength(4);
    expect(h.lines[3]).toContain('木星落第9宫');
    expect(lookup('vd-sign|天蝎|8')!.lines[1]).toContain('第8宫');
    expect(lookup('vd-term|入旺')).toBeTruthy();
  });
});

describe('紫微解释覆盖', () => {
  const names = new Set<string>();
  const extras = new Set<string>();
  const bright = new Set<string>();
  const palaces = new Set<string>();
  for (const d of ['1990-1-5', '1985-6-20', '2000-8-16', '1977-11-2', '1995-3-30']) {
    for (let t = 0; t < 13; t++) {
      const a = astro.bySolar(d, t, '女', true, 'zh-CN');
      for (const p of a.palaces) {
        [...p.majorStars, ...p.minorStars, ...p.adjectiveStars].forEach((s) => names.add(s.name));
        p.majorStars.forEach((s) => s.brightness && bright.add(s.brightness));
        [p.changsheng12, p.boshi12, p.jiangqian12, p.suiqian12].forEach((x) => extras.add(x));
        palaces.add(p.name);
      }
      const h = a.horoscope(new Date('2026-12-01'));
      [...(h.yearly.stars ?? []), ...(h.decadal.stars ?? [])].flat().forEach((s) => names.add(s.name));
    }
  }
  it('每颗星都有自己的解释（不走杂曜兜底）', () => {
    const missing = [...names].filter((n) => !MAJOR[n] && !MINOR[n] && !ADJ[n] && !horoStar(n));
    expect(missing).toEqual([]);
  });
  it('亮度、宫名、长生和神煞都有解释', () => {
    expect([...bright].filter((b) => !BRIGHTNESS[b])).toEqual([]);
    expect([...palaces].filter((p) => !PALACES[p] && !PALACES[`${p}宫`])).toEqual([]);
    expect([...extras].filter((x) => !DI_SHI[x] && !GROUPS.some((g) => g.names.includes(x)))).toEqual([]);
  });
});
