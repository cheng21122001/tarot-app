import { describe, expect, it } from 'vitest';
import { buildVedicChart } from './chart';
import { vedicLookup } from './hint';
import { vedicRelations } from './relations';

// 2000-08-16 04:30 成都（同 relations.test）
const c = buildVedicChart({ calendar: 'solar', date: '2000-08-16', leapMonth: false, time: '04:30', gender: 'female', place: { name: '成都', lat: 30.66, lon: 104.07, tz: 'Asia/Shanghai' } }, 2026)!;

describe('vedicLookup', () => {
  it('星宿：主星、足对应的 D9', () => {
    const moon = c.moon;
    const h = vedicLookup(c, `vd-nak|${moon.nak}|${moon.pada}|月亮`)!;
    expect(h.lines.join()).toContain('主星');
    // 足对应的九分盘星座要和月亮的 D9 一致
    expect(h.lines.join()).toContain(`对应九分盘的${['白羊', '金牛', '双子', '巨蟹', '狮子', '处女', '天秤', '天蝎', '射手', '摩羯', '水瓶', '双鱼'][moon.navamsa]}`);
  });
  it('每颗星的星宿足都对上 D9', () => {
    for (const p of c.planets) {
      expect(vedicLookup(c, `vd-nak|${p.nak}|${p.pada}|x`)!.lines.join()).toContain('对应九分盘的');
      expect((p.nak * 4 + p.pada - 1) % 12).toBe(p.navamsa);
    }
  });
  it('大运列出九段小运', () => {
    const h = vedicLookup(c, 'vd-md|1')!;
    expect(h.lines.find((l) => l.startsWith('里面的小运'))!.split('，')).toHaveLength(9);
  });
  it('罗计大运借定位星说明宫位', () => {
    const i = c.mahadashas.findIndex((d) => d.lord === 'rahu');
    expect(vedicLookup(c, `vd-md|${i}`)!.lines.join()).toContain('影子星不主管宫位');
  });
  it('小运和行运能查到', () => {
    expect(vedicLookup(c, 'vd-ad|1|2')?.title).toContain('小运');
    expect(vedicLookup(c, 'vd-tr|saturn|0')?.title).toContain('土星行经');
  });
});

describe('灵魂星', () => {
  it('取七颗实星里度数最高的', () => {
    const real = c.planets.filter((p) => p.id !== 'rahu' && p.id !== 'ketu');
    const top = real.reduce((a, b) => (b.deg > a.deg ? b : a));
    const names: Record<string, string> = { sun: '太阳', moon: '月亮', mars: '火星', mercury: '水星', jupiter: '木星', venus: '金星', saturn: '土星' };
    expect(vedicRelations(c).some((r) => r.title === `灵魂星（Atmakaraka）：${names[top.id]}`)).toBe(true);
  });
});
