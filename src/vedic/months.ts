import type { Relation } from '../bazi/relations';
import { HOUSES, PLANETS } from '../hints/vedic';
import { md, PLANET_NAMES, SIGNS, type VedicChart } from './chart';

// 吠陀太阳月：太阳每月换一个星座，看它走过本命盘的哪一宫、碰到哪些本命星。

export interface SunMonth {
  sign: number;
  start: string;
  house: number;
  tags: string[];
  relations: Relation[];
}

const dist = (from: number, to: number) => ((to - from + 12) % 12) + 1;

export function sunMonths(c: VedicChart): SunMonth[] {
  const sunSign = c.planets.find((p) => p.id === 'sun')!.sign;
  return c.solarMonths.map((m, k) => {
    const house = dist(c.baseSign, m.sign);
    const key = `vd:month:${k}`;
    const tags: string[] = [];
    const rel: Relation[] = [];
    const here = c.planets.filter((p) => p.sign === m.sign && p.id !== 'sun');
    rel.push({ title: `太阳过第${house}宫`, text: `太阳进${SIGNS[m.sign]}，走过本命${HOUSES[house]}这个月太阳照在这一块。`, weight: 8, keys: [key] });
    if (m.sign === sunSign) {
      tags.push('太阳回归');
      rel.push({ title: '太阳回归', text: '太阳回到出生时的星座，是自己的生日月。', weight: 9, keys: [key] });
    }
    if (c.lagna && m.sign === c.lagna.sign) tags.push('过上升');
    if (m.sign === c.moon.sign) {
      tags.push('过月亮');
      rel.push({ title: '太阳过本命月亮', text: '太阳经过本命月亮所在的星座。', weight: 7, keys: [key] });
    }
    if (house === 10) tags.push('事业宫');
    for (const p of here) {
      rel.push({ title: `太阳会本命${PLANET_NAMES[p.id]}`, text: `${SIGNS[m.sign]}里有本命${PLANET_NAMES[p.id]}，太阳经过时把它点亮：${PLANETS[PLANET_NAMES[p.id]]}`, weight: ['saturn', 'rahu', 'ketu', 'jupiter'].includes(p.id) ? 7 : 5, keys: [key] });
      if (['saturn', 'jupiter', 'rahu', 'ketu'].includes(p.id)) tags.push(`会${PLANET_NAMES[p.id].slice(0, 1)}`);
    }
    return { sign: m.sign, start: md(m.start, c.tz), house, tags: [...new Set(tags)].slice(0, 2), relations: rel.sort((a, b) => b.weight - a.weight) };
  });
}
