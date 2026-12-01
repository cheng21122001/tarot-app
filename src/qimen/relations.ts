import type { Relation } from '../bazi/relations';
import { palaceOfStem, type QimenChart, type QPalace } from './chart';
import { QUESTIONS } from './meanings';

const PALACE_WX: Record<string, string> = { 坎: '水', 坤: '土', 震: '木', 巽: '木', 中: '土', 乾: '金', 兑: '金', 艮: '土', 离: '火' };
const SHENG: Record<string, string> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const pk = (p: string) => `qm:palace:${p}`;
// 库里的格局名（简体）对应的白话；门迫宫迫和义三条出处是同一段长注，不重复贴。
const PLAIN: [RegExp, string][] = [
  [/^伏吟/, '凡事闭塞、停滞，宜静守，不宜主动。'],
  [/^反吟/, '事情反复、来回变动，得而复失。'],
  [/^门迫/, '吉门被迫，吉事难成；凶门被迫，凶事更凶。'],
  [/^宫迫/, '宫克门，门的作用受制，事情力不从心。'],
  [/^和义/, '宫生门，吉门和义吉上加吉，凶门和义凶也减轻。'],
  [/五不遇时/, '时干克日干，诸事不宜，尤其忌出行和开始新事。'],
  [/三奇得使/, '奇遇其使，三奇得用，吉事顺利。'],
  [/三奇入墓/, '奇星入墓，光彩被埋，吉事难以显出。'],
  [/遁/, '天遁、地遁、人遁都是大吉格，宜谋划、求事、隐匿。'],
  [/六仪击刑/, '六仪落在自刑的宫，主刑伤、官非，诸事不利。'],
  [/截路空亡/, '路被截断，出行和推进的事半途受阻。'],
];
const SAME_QUOTE = /^(门迫|宫迫|和义)/;
const gong = (p: string) => (p === '中' ? '中宫' : `${p}宫`);

function find(c: QimenChart, name: string): QPalace | undefined {
  if (name === '日干') return palaceOfStem(c, c.pillars[2][0]);
  if (name === '时干') return palaceOfStem(c, c.pillars[3][0]);
  if (name === '值符') return c.palaces.find((p) => p.name === c.zhiFuPalace);
  if (name === '值使') return c.palaces.find((p) => p.name === c.zhiShiPalace);
  if (name.length === 1) return palaceOfStem(c, name);
  return c.palaces.find((p) => p.door === name || p.star === name || p.god === name);
}

export function palaceSummary(c: QimenChart, p: QPalace): string {
  const parts = [p.god, p.star && `${p.star}${p.starState ? `（${p.starState}）` : ''}`, p.door && `${p.door}${p.doorState ? `（${p.doorState}）` : ''}`, `天盘${p.tian}加地盘${p.di}`].filter(Boolean);
  const flags = [c.kong.palaces.includes(p.name) ? '逢空亡' : '', c.ma.palace === p.name ? '有马星' : ''].filter(Boolean);
  return `${gong(p.name)}：${parts.join('，')}${flags.length ? `，${flags.join('，')}` : ''}。`;
}

export type Target = 'male' | 'female' | 'same';

export function qimenRelations(c: QimenChart, question: keyof typeof QUESTIONS, target: Target = 'male'): Relation[] {
  const out: Relation[] = [];

  // 用神：同一宫的合并成一条
  const groups = new Map<QPalace, { name: string; why: string }[]>();
  const items = [...QUESTIONS[question].items];
  if (question === 'love') {
    if (target === 'female') items.unshift({ name: '乙', why: '问女方以乙为用' });
    else if (target === 'male') items.unshift({ name: '庚', why: '问男方以庚为用' });
    else items.push({ name: '时干', why: '同性关系以六合为主，时干看对方' });
  }
  for (const it of items) {
    const p = find(c, it.name);
    if (p) groups.set(p, [...(groups.get(p) ?? []), it]);
  }
  for (const [p, its] of groups) {
    const inPalace = c.patterns.filter((x) => x.palace === p.name && x.kind === '格局').map((x) => `${x.name}（${x.luck}）`);
    out.push({
      title: `用神 ${its.map((i) => i.name).join('、')} 落${gong(p.name)}`,
      text: `${its.map((i) => `${i.name}：${i.why}`).join('；')}。${palaceSummary(c, p)}${inPalace.length ? `这一宫有格局：${inPalace.join('、')}。` : ''}${c.kong.palaces.includes(p.name) ? '用神逢空，事情容易落空、拖延，等出空或冲空时应验。' : ''}`,
      weight: 10,
      keys: [pk(p.name)],
    });
  }

  if (question === 'health') out.push({ title: '先说一句', text: '奇门只看趋势和时机，不能代替就医和检查。身体不适请先看医生。', weight: 11, keys: [] });

  // 日干与时干：自己与所问之事
  const me = find(c, '日干');
  const thing = find(c, '时干');
  if (me && thing) {
    const [a, b] = [PALACE_WX[me.name], PALACE_WX[thing.name]];
    let rel = '';
    if (me === thing) rel = '日干和时干同宫，自己和所问的事紧贴在一起，事情由自己主导。';
    else if (a === b) rel = `两宫都属${a}，比和，自己和这件事步调一致。`;
    else if (SHENG[b] === a) rel = `时干宫${b}生日干宫${a}，事来生我，这件事对自己有利、得助。`;
    else if (SHENG[a] === b) rel = `日干宫${a}生时干宫${b}，我去生事，要付出心力去成全它。`;
    else if (SHENG[SHENG[a]] === b) rel = `日干宫${a}克时干宫${b}，我克事，自己能掌控局面，但要用力。`;
    else rel = `时干宫${b}克日干宫${a}，事来克我，这件事给自己带来压力。`;
    out.push({ title: `日干落${gong(me.name)}、时干落${gong(thing.name)}`, text: `日干${c.pillars[2][0]}代表自己，时干${c.pillars[3][0]}代表所问的事。${rel}`, weight: 9, keys: [pk(me.name), pk(thing.name)] });
  }

  // 值符、值使
  out.push({ title: `值符${c.zhiFu}落${gong(c.zhiFuPalace)}`, text: `本旬旬首${c.xunShou}，遁于${c.fuShou}，值符星${c.zhiFu}落${gong(c.zhiFuPalace)}，是当前主事的力量和贵人所在。`, weight: 6, keys: [pk(c.zhiFuPalace)] });
  out.push({ title: `值使${c.zhiShi}落${gong(c.zhiShiPalace)}`, text: `值使门${c.zhiShi}落${gong(c.zhiShiPalace)}，是事情推进的通道和执行者所在。`, weight: 6, keys: [pk(c.zhiShiPalace)] });

  // 空亡、马星
  for (const p of c.kong.palaces) out.push({ title: `${gong(p)}空亡`, text: `时柱${c.pillars[3]}，旬空在${c.kong.zhi.join('、')}，落${gong(p)}。这一宫的人事虚而不实、容易落空或延迟；吉格减吉，凶格也减凶。`, weight: 5, keys: [pk(p)] });
  out.push({ title: `马星在${gong(c.ma.palace)}`, text: `时支${c.pillars[3][1]}的驿马在${c.ma.zhi}，落${gong(c.ma.palace)}。马星主动、快、出行和变动，所在宫的事情走得快。`, weight: 4, keys: [pk(c.ma.palace)] });

  // 库里判出的格局和十干克应，带出处
  for (const x of c.patterns) {
    const isGe = x.kind === '格局';
    out.push({
      title: `${x.name}${x.palace ? `（${gong(x.palace)}）` : ''}${x.luck && x.luck !== '中性' ? ` · ${x.luck}` : ''}`,
      text: [isGe ? PLAIN.find(([re]) => re.test(x.name))?.[1] : '', x.detail, x.words && `断语：「${x.words}」`, x.reading && `读法：${x.reading}`, x.source && `出处：${x.source}${!x.words && x.quote && !SAME_QUOTE.test(x.name) ? `「${x.quote}」` : ''}`]
        .filter(Boolean)
        .join('。')
        .replace(/。。/g, '。'),
      weight: isGe ? (x.palace ? 7 : 8) : 3,
      keys: x.palace ? [pk(x.palace)] : c.palaces.map((p) => pk(p.name)),
    });
  }

  return out.sort((a, b) => b.weight - a.weight);
}
