import { HOUSES } from '../hints/vedic';
import { PLANET_NAMES, SIGNS, signLord, type PlanetId, type VedicChart } from '../vedic/chart';
import type { Topic, TopicView } from './topics';

const PLAN: Record<Topic, { houses: number[]; stars: [PlanetId, string][] }> = {
  感情: { houses: [7, 5], stars: [['venus', '看感情和伴侣'], ['moon', '看情绪和亲近感']] },
  事业: { houses: [10, 6], stars: [['sun', '看地位和权威'], ['saturn', '看工作和耐力'], ['mercury', '看技能和沟通']] },
  钱财: { houses: [2, 11], stars: [['jupiter', '看财富和扩张'], ['venus', '看享受和物质']] },
  学业: { houses: [4, 5, 9], stars: [['mercury', '看思考和表达'], ['jupiter', '看老师和高等学问']] },
  家人: { houses: [4, 9, 3], stars: [['moon', '看母亲'], ['sun', '看父亲'], ['mars', '看兄弟姐妹']] },
  子女: { houses: [5], stars: [['jupiter', '看子女']] },
  身体: { houses: [1, 6, 8], stars: [['sun', '看体质和元气'], ['moon', '看情绪和体液']] },
};

export function vedicTopic(c: VedicChart, t: Topic, female: boolean): TopicView {
  const plan = PLAN[t];
  const keys: string[] = [];
  const by = (id: PlanetId) => c.planets.find((p) => p.id === id)!;
  const place = (id: PlanetId) => {
    const p = by(id);
    const node = id === 'rahu' || id === 'ketu';
    return `${SIGNS[p.sign]}、第${p.house}宫${p.dignity ? `，${p.dignity}` : ''}${p.retro && !node ? '，逆行' : ''}`;
  };
  const items = plan.houses.map((h) => {
    const sign = (c.baseSign + h - 1) % 12;
    const lord = signLord(sign);
    const here = c.planets.filter((p) => p.house === h).map((p) => PLANET_NAMES[p.id]);
    keys.push(`vd:house:${h}`);
    return { title: HOUSES[h].replace(/：.*/, ''), text: `${HOUSES[h].replace(/^.*?：/, '')}落${SIGNS[sign]}，宫里${here.length ? `有${here.join('、')}` : '没有星'}。宫主${PLANET_NAMES[lord]}在${place(lord)}。` };
  });
  const stars: [PlanetId, string][] = t === '感情' && female ? [...plan.stars, ['jupiter', '女命也看丈夫']] : plan.stars;
  for (const [id, why] of stars) {
    keys.push(`vd:planet:${PLANET_NAMES[id]}`);
    items.push({ title: `${PLANET_NAMES[id]} · ${why}`, text: `落${place(id)}。九分盘在${SIGNS[by(id).navamsa]}。` });
  }
  if (t === '感情') {
    const real = c.planets.filter((p) => p.id !== 'rahu' && p.id !== 'ketu');
    const dk = real.reduce((a, b) => (b.deg < a.deg ? b : a));
    items.push({ title: `配偶星 · ${PLANET_NAMES[dk.id]}`, text: `七颗实星里度数最低的是${PLANET_NAMES[dk.id]}，落${place(dk.id)}。九分盘在${SIGNS[dk.navamsa]}。` });
  }
  return { items, keys };
}
