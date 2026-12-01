import type { Relation } from '../bazi/relations';
import { getCard } from '../cards/deck';
import { COURT_INFO, NUMBER_INFO, SUIT_INFO } from './meanings';
import type { Spread } from './spreads';

// 一组牌之间的牵连：大牌比例、元素分布、重复数字、宫廷牌、正逆比例、相邻两张的元素尊贵（相生相克）、牌阵关键位置的对照。
// 大牌的元素按金色黎明体系的星象对应。

export interface Drawn {
  id: string;
  reversed: boolean;
}

const MAJOR_EL = ['风', '风', '水', '土', '火', '土', '风', '水', '火', '土', '火', '风', '水', '水', '火', '土', '火', '风', '水', '火', '火', '土'];
const FRIEND: Record<string, string> = { 火: '风', 风: '火', 水: '土', 土: '水' };
const ENEMY: Record<string, string> = { 火: '水', 水: '火', 风: '土', 土: '风' };

export function elementOf(id: string): string {
  const c = getCard(id);
  return c.group === 'major' ? MAJOR_EL[Number(id.slice(-2))] : SUIT_INFO[c.group].el;
}
const rank = (id: string) => Number(id.slice(-2));
const label = (d: Drawn) => `${getCard(d.id).nameZh}${d.reversed ? '（逆）' : ''}`;
const key = (i: number) => `tr:${i}`;

export function tarotRelations(spread: Spread, draws: (Drawn | null)[]): Relation[] {
  const items = draws.map((d, i) => (d ? { d, i, card: getCard(d.id), el: elementOf(d.id) } : null)).filter((x): x is NonNullable<typeof x> => Boolean(x));
  const out: Relation[] = [];
  const n = items.length;
  if (n === 0) return out;
  const pos = (i: number) => spread.positions[i]?.name ?? `第${i + 1}张`;

  // 大牌比例
  const majors = items.filter((x) => x.card.group === 'major');
  if (n >= 3) {
    const ratio = majors.length / n;
    out.push({
      title: `大阿卡纳 ${majors.length}/${n}`,
      text: ratio >= 0.5 ? `大牌占一半以上（${majors.map((x) => x.card.nameZh).join('、')}），这件事牵涉人生层面的课题，外力和时机的影响大，不完全由个人掌控。` : majors.length === 0 ? '全是小牌，这件事主要是日常层面的，靠自己的选择和行动就能改变。' : `大牌${majors.map((x) => `${x.card.nameZh}在「${pos(x.i)}」`).join('、')}，是这组牌里分量最重的地方。`,
      weight: ratio >= 0.5 || majors.length === 0 ? 8 : 6,
      keys: majors.map((x) => key(x.i)),
    });
  }

  // 元素分布
  if (n >= 3) {
    const count: Record<string, number> = { 火: 0, 水: 0, 风: 0, 土: 0 };
    items.forEach((x) => count[x.el]++);
    const top = Object.entries(count).sort((a, b) => b[1] - a[1]);
    const missing = top.filter(([, v]) => v === 0).map(([k]) => k);
    const EL_MEAN: Record<string, string> = { 火: '行动和热情', 水: '情感和关系', 风: '思考和沟通', 土: '现实和物质' };
    out.push({
      title: `元素 ${top.map(([k, v]) => `${k}${v}`).join(' ')}`,
      text: `${top[0][1] >= Math.ceil(n / 2) ? `${top[0][0]}元素最多，重心在${EL_MEAN[top[0][0]]}。` : '元素分布比较平均。'}${missing.length ? `缺${missing.join('、')}，${missing.map((m) => EL_MEAN[m]).join('、')}这方面是盲点或暂时不在考虑里。` : ''}`,
      weight: 6,
      keys: [],
    });
  }

  // 重复数字（含大牌对应：魔术师 1、女祭司 2 等只在小牌里算数字）
  const byRank = new Map<number, typeof items>();
  items.filter((x) => x.card.group !== 'major' && rank(x.d.id) <= 10).forEach((x) => byRank.set(rank(x.d.id), [...(byRank.get(rank(x.d.id)) ?? []), x]));
  for (const [r, xs] of byRank) {
    if (xs.length < 2) continue;
    out.push({ title: `${xs.length} 张数字 ${r}`, text: `${xs.map((x) => x.card.nameZh).join('、')}都是 ${r}。数字 ${r} 代表${NUMBER_INFO[r]}，这个主题在这件事里反复出现。`, weight: xs.length >= 3 ? 7 : 5, keys: xs.map((x) => key(x.i)) });
  }

  // 宫廷牌
  const courts = items.filter((x) => x.card.group !== 'major' && rank(x.d.id) >= 11);
  if (courts.length >= 2) out.push({ title: `${courts.length} 张宫廷牌`, text: `${courts.map((x) => `${x.card.nameZh}（${COURT_INFO[rank(x.d.id)].split('：')[0]}）`).join('、')}。宫廷牌多，说明这件事里牵涉的人多，或者问题的关键在人的性格和态度上。`, weight: 5, keys: courts.map((x) => key(x.i)) });

  // 正逆比例
  const rev = items.filter((x) => x.d.reversed);
  if (n >= 3 && rev.length / n >= 0.6) out.push({ title: `逆位 ${rev.length}/${n}`, text: '逆位占多数，能量偏向受阻、延迟或转向内在，事情还没准备好往外推，宜先处理内部的问题。', weight: 6, keys: rev.map((x) => key(x.i)) });

  // 相邻两张的元素尊贵
  for (let k = 0; k + 1 < items.length; k++) {
    const [a, b] = [items[k], items[k + 1]];
    if (b.i !== a.i + 1) continue;
    let rel = '';
    if (a.el === b.el) rel = `同为${a.el}元素，互相加强，这两张的意思都更突出。`;
    else if (FRIEND[a.el] === b.el) rel = `${a.el}与${b.el}相生，配合顺畅，两张互相支持。`;
    else if (ENEMY[a.el] === b.el) rel = `${a.el}与${b.el}相克，两张互相削弱，这两个位置之间有拉扯。`;
    else rel = `${a.el}与${b.el}中性，关系平常。`;
    out.push({ title: `${pos(a.i)}→${pos(b.i)}：${a.el}${b.el}`, text: `${label(a.d)}和${label(b.d)}，${rel}`, weight: ENEMY[a.el] === b.el ? 4 : 2, keys: [key(a.i), key(b.i)] });
  }

  // 凯尔特十字关键位置对照
  if (spread.id === 'celtic') {
    const at = (i: number) => items.find((x) => x.i === i);
    const pairs: [number, number, string][] = [
      [0, 1, '现状与阻碍：横在现状上的这张是助力还是阻力，看两张的元素。'],
      [3, 5, '过去与近未来：事情从哪来、往哪去。'],
      [4, 9, '目标与结果：想要的和会得到的是否一致。'],
      [6, 7, '自己与环境：自己的态度和外部是否合拍。'],
    ];
    for (const [x, y, what] of pairs) {
      const [a, b] = [at(x), at(y)];
      if (!a || !b) continue;
      const tone = a.el === b.el ? '同元素，一致' : FRIEND[a.el] === b.el ? '相生，协调' : ENEMY[a.el] === b.el ? '相克，有落差' : '中性';
      out.push({ title: `${pos(x)} vs ${pos(y)}`, text: `${what}这里是${label(a.d)}对${label(b.d)}，${a.el}对${b.el}，${tone}。`, weight: 7, keys: [key(x), key(y)] });
    }
  }

  // 结果落在大牌
  const last = items[items.length - 1];
  if (n >= 3 && last.i === spread.positions.length - 1 && last.card.group === 'major') out.push({ title: `结尾是大牌${last.card.nameZh}`, text: `最后一张「${pos(last.i)}」是大牌${label(last.d)}，结果带有转折性，影响会比较深。`, weight: 6, keys: [key(last.i)] });

  return out.sort((a, b) => b.weight - a.weight);
}
