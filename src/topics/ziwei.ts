import { PALACES } from '../hints/ziwei';
import { sanFangOf, type ZBoard, type ZPalace, type ZStar } from '../ziwei/board';
import type { Topic, TopicView } from './topics';

const PLAN: Record<Topic, { palaces: string[]; stars: string[] }> = {
  感情: { palaces: ['夫妻', '福德'], stars: ['红鸾', '天喜', '天姚', '咸池', '贪狼', '廉贞'] },
  事业: { palaces: ['官禄', '迁移', '仆役'], stars: ['左辅', '右弼', '天魁', '天钺'] },
  钱财: { palaces: ['财帛', '田宅'], stars: ['禄存', '武曲', '太阴', '天府'] },
  学业: { palaces: ['官禄', '父母'], stars: ['文昌', '文曲', '天魁', '天钺', '化科'] },
  家人: { palaces: ['父母', '兄弟', '田宅'], stars: ['太阳', '太阴', '天梁'] },
  子女: { palaces: ['子女'], stars: ['红鸾', '天喜'] },
  身体: { palaces: ['疾厄', '命宫'], stars: [] },
};

const pn = (n: string) => (n.endsWith('宫') ? n : `${n}宫`);
const star = (s: ZStar) => `${s.name}${s.bright ? `（${s.bright}）` : ''}${s.mutagen ? `化${s.mutagen}` : ''}`;
const majors = (p: ZPalace) => p.majors.map(star).join('、');

export function ziweiTopic(b: ZBoard, t: Topic): TopicView {
  const keys: string[] = [];
  const items = PLAN[t].palaces.map((name) => {
    const p = b.palaces.find((x) => x.name === name)!;
    keys.push(`zw:palace:${name}`);
    const opp = b.palaces[(p.index + 6) % 12];
    const others = sanFangOf(p.index).slice(0, 2).map((k) => b.palaces[k]);
    const main = p.majors.length ? `主星${majors(p)}。` : `没有主星，借对宫${pn(opp.name)}的${majors(opp)}来看。`;
    return {
      title: `${pn(name)} · ${p.stem}${p.branch}`,
      text: `${PALACES[name] ?? ''}${main}${p.minors.length ? `同宫有${p.minors.map(star).join('、')}。` : ''}对宫${pn(opp.name)}${majors(opp) || '无主星'}；三合${others.map((o) => `${pn(o.name)}${majors(o) || '无主星'}`).join('，')}。大限${p.range[0]}到${p.range[1]}岁走这里。`,
    };
  });
  const at = PLAN[t].stars.flatMap((n) => {
    for (const p of b.palaces) {
      const s = [...p.majors, ...p.minors, ...p.adjs].find((x) => (n === '化科' ? x.mutagen === '科' : x.name === n));
      if (s) return [`${n === '化科' ? `${s.name}化科` : star(s)}在${pn(p.name)}`];
    }
    return [];
  });
  if (at.length) items.push({ title: '相关的星', text: `${at.join('，')}。` });
  return { items, keys };
}
