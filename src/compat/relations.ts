import { astro } from 'iztro';
import { shiShen, type BaziChart } from '../bazi/chart';
import { CHONG, GAN_CHONG, GAN_HE, HAI, pair, SAN_HE, WX, ZHI_HE, type Relation } from '../bazi/relations';
import { PLANET_NAMES, SIGNS, type VedicChart } from '../vedic/chart';
import type { ZiweiInput } from '../ziwei/input';

// 合盘：两张盘之间的牵连。只讲倾向，不下断语。A、B 是两位命主的称呼。

export interface Person {
  name: string;
  gender: 'male' | 'female';
}

const SHENG: Record<string, string> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const KE: Record<string, string> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
const ANIMAL: Record<string, string> = { 子: '鼠', 丑: '牛', 寅: '虎', 卯: '兔', 辰: '龙', 巳: '蛇', 午: '马', 未: '羊', 申: '猴', 酉: '鸡', 戌: '狗', 亥: '猪' };
const XING3: string[][] = [['寅', '巳', '申'], ['丑', '戌', '未']];

function zhiRel(x: string, y: string): { kind: string; text: string; good: boolean } | null {
  if (x === y) return { kind: '相同', text: '同气，节奏相近，相处自然，但也容易同样的毛病互相放大', good: true };
  const he = pair(x, y, ZHI_HE);
  if (he) return { kind: '六合', text: '六合，亲近、互相吸引，容易走到一起', good: true };
  const san = SAN_HE.find((g) => g.slice(0, 3).includes(x) && g.slice(0, 3).includes(y));
  if (san) return { kind: `半合${san[3]}`, text: `同属${san.slice(0, 3).join('')}三合${san[3]}局，志趣相投、能合作`, good: true };
  if (pair(x, y, CHONG)) return { kind: '相冲', text: '相冲，个性和节奏相反，互相吸引也互相刺激，容易争执、聚少离多', good: false };
  if (pair(x, y, HAI)) return { kind: '相害', text: '相害，暗里有芥蒂，容易互相猜疑、拖累', good: false };
  if (XING3.some((g) => g.includes(x) && g.includes(y)) || (x + y).match(/^(子卯|卯子)$/)) return { kind: '相刑', text: '相刑，相处有摩擦，说话做事容易刺到对方', good: false };
  return null;
}

export function baziCompat(a: BaziChart, b: BaziChart, pa: Person, pb: Person): Relation[] {
  const out: Relation[] = [];
  const [ga, gb] = [a.pillars[2].gan, b.pillars[2].gan];
  const [wa, wb] = [WX[ga], WX[gb]];

  // 日干：两个人本身
  const he = pair(ga, gb, GAN_HE);
  let dayText = '';
  if (he) dayText = `${ga}${gb}相合，两人天生互相吸引、容易亲近，是合盘里很好的一条。`;
  else if (pair(ga, gb, GAN_CHONG)) dayText = `${ga}${gb}相冲，想法和做事方式差异大，需要多磨合。`;
  else if (wa === wb) dayText = `同为${wa}，比和，像朋友、像同类，理解彼此，但也可能互不相让。`;
  else if (SHENG[wa] === wb) dayText = `${pa.name}的${wa}生${pb.name}的${wb}，${pa.name}付出、照顾得多。`;
  else if (SHENG[wb] === wa) dayText = `${pb.name}的${wb}生${pa.name}的${wa}，${pb.name}付出、照顾得多。`;
  else if (KE[wa] === wb) dayText = `${pa.name}的${wa}克${pb.name}的${wb}，${pa.name}更强势，${pb.name}容易感到被管。`;
  else dayText = `${pb.name}的${wb}克${pa.name}的${wa}，${pb.name}更强势，${pa.name}容易感到被管。`;
  out.push({ title: `日干 ${ga}${wa} × ${gb}${wb}`, text: `日干代表本人。${dayText}`, weight: he ? 10 : 8, keys: [] });

  // 对方日干在我盘里是什么十神；女看官杀为夫星，男看财星为妻星
  for (const [me, other, pm, po] of [[ga, gb, pa, pb], [gb, ga, pb, pa]] as const) {
    const ss = shiShen(me, other);
    const spouse = pm.gender === 'female' ? ['正官', '七杀'] : ['正财', '偏财'];
    const isSpouse = spouse.includes(ss);
    out.push({
      title: `${po.name}对${pm.name}是${ss}`,
      text: `${po.name}的日干${other}，在${pm.name}的盘里是${ss}。${isSpouse ? `${pm.gender === 'female' ? '女命以官杀为夫星' : '男命以财星为妻星'}，对方正落在配偶星上，是传统合婚里看重的一点。` : ''}${ss.includes('印') ? `印主照顾和包容，${po.name}给${pm.name}安全感。` : ss.includes('食') || ss.includes('伤') ? `食伤主表达和付出，${pm.name}在${po.name}面前放得开，也会想照顾${po.name}。` : ss.includes('比') || ss.includes('劫') ? '比劫像同辈伙伴，平等相处，也有竞争。' : ss.includes('财') ? `财主掌控和现实，${pm.name}会想照顾、安排${po.name}。` : `官杀主约束和尊重，${po.name}让${pm.name}有压力，也让${pm.name}收敛。`}`,
      weight: isSpouse ? 8 : 6,
      keys: [],
    });
  }

  // 日支（配偶宫）
  const [za, zb] = [a.pillars[2].zhi, b.pillars[2].zhi];
  const dz = zhiRel(za, zb);
  if (dz) out.push({ title: `日支 ${za}${zb}${dz.kind}`, text: `日支是配偶宫，代表亲密关系里的状态。${za}与${zb}${dz.text}。`, weight: 9, keys: [] });

  // 年支（属相）
  const [ya, yb] = [a.pillars[0].zhi, b.pillars[0].zhi];
  const yz = zhiRel(ya, yb);
  if (yz) out.push({ title: `属相 ${ANIMAL[ya]}${ANIMAL[yb]}${yz.kind}`, text: `年支代表家庭背景和外在的相处。${ANIMAL[ya]}（${ya}）与${ANIMAL[yb]}（${yb}）${yz.text}，也牵涉两边家庭是否合得来。`, weight: 5, keys: [] });

  // 五行互补
  for (const [x, y, px, py] of [[a, b, pa, pb], [b, a, pb, pa]] as const) {
    const lack = (Object.keys(x.wuXing) as (keyof typeof x.wuXing)[]).filter((w) => x.wuXing[w] === 0 && y.wuXing[w] >= 2);
    if (lack.length) out.push({ title: `${py.name}补${px.name}的${lack.join('、')}`, text: `${px.name}的盘里没有${lack.join('、')}，${py.name}的盘里有${lack.map((w) => `${y.wuXing[w]}个${w}`).join('、')}，在一起时${py.name}能补上${px.name}缺的那一块。`, weight: 6, keys: [] });
  }

  return out.sort((x, y) => y.weight - x.weight);
}

// 紫微：互看命宫与夫妻宫，生年四化星落进对方盘的哪一宫。
function chartOf(i: ZiweiInput) {
  return i.birthdayType === 'solar'
    ? astro.bySolar(i.birthday, i.birthTime, i.gender, true, 'zh-CN')
    : astro.byLunar(i.birthday, i.birthTime, i.gender, i.isLeapMonth, true, 'zh-CN');
}
const PALACE_SHORT: Record<string, string> = {
  命宫: '本人', 兄弟: '兄弟朋友', 夫妻: '感情婚姻', 子女: '子女和亲密', 财帛: '钱财', 疾厄: '身体', 迁移: '外出和社交', 仆役: '朋友同事', 官禄: '事业', 田宅: '家宅', 福德: '精神和享受', 父母: '长辈和文书',
};
const pn = (n: string) => (n.endsWith('宫') ? n : `${n}宫`);

export function ziweiCompat(ia: ZiweiInput, ib: ZiweiInput, pa: Person, pb: Person): Relation[] {
  const out: Relation[] = [];
  const [A, B] = [chartOf(ia), chartOf(ib)];
  const majorsOf = (c: ReturnType<typeof chartOf>, name: string) => c.palace(name as Parameters<typeof c.palace>[0])?.majorStars.map((s) => s.name) ?? [];
  const where = (c: ReturnType<typeof chartOf>, star: string) => c.palaces.find((p) => [...p.majorStars, ...p.minorStars].some((s) => s.name === star));

  for (const [X, Y, px, py] of [[A, B, pa, pb], [B, A, pb, pa]] as const) {
    // 我的夫妻宫 vs 对方命宫
    const spouse = majorsOf(X, '夫妻');
    const otherMing = majorsOf(Y, '命宫');
    const same = spouse.filter((s) => otherMing.includes(s));
    out.push({
      title: `${px.name}的夫妻宫 × ${py.name}的命宫`,
      text: `${px.name}夫妻宫是${spouse.join('、') || '空宫（借对宫看）'}，${py.name}命宫是${otherMing.join('、') || '空宫（借对宫看）'}。${same.length ? `有相同的${same.join('、')}，${py.name}正是${px.name}心里理想伴侣的样子，契合度高。` : `星曜不同，${py.name}和${px.name}心里理想的伴侣类型不完全一样，需要相互适应。`}`,
      weight: same.length ? 9 : 6,
      keys: [],
    });
    // 对方命宫主星在我盘里落哪宫
    for (const s of otherMing.slice(0, 2)) {
      const p = where(X, s);
      if (p) out.push({ title: `${py.name}的命主星${s}落${px.name}${pn(p.name)}`, text: `${py.name}命宫的${s}，在${px.name}的盘里落在${pn(p.name)}。${py.name}在${px.name}心里多和「${PALACE_SHORT[p.name] ?? p.name}」连在一起${p.name === '夫妻' ? '，正落夫妻宫，很像命中注定的伴侣' : p.name === '命宫' ? '，落在命宫，像另一个自己' : ''}。`, weight: p.name === '夫妻' || p.name === '命宫' ? 8 : 5, keys: [] });
    }
    // 我的生年四化星落在对方盘的哪宫
    const muts = X.palaces.flatMap((p) => [...p.majorStars, ...p.minorStars].filter((s) => s.mutagen).map((s) => ({ star: s.name, m: s.mutagen as string })));
    for (const { star, m } of muts) {
      const p = where(Y, star);
      if (!p) continue;
      const key = p.name === '命宫' || p.name === '夫妻';
      const area = p.name === '命宫' ? `${py.name}本人` : `${py.name}的${PALACE_SHORT[p.name] ?? p.name}`;
      const tone: Record<string, string> = { 禄: `${px.name}会给${area}带来好处和缘分`, 权: `${px.name}对${area}有主导和影响力`, 科: `${px.name}给${area}带来体面和帮助`, 忌: `${px.name}对${area}执着、放不下，在意也容易起摩擦` };
      out.push({ title: `${px.name}的化${m}（${star}）入${py.name}${pn(p.name)}`, text: `${px.name}的生年化${m}是${star}，在${py.name}的盘里落${pn(p.name)}：${tone[m]}。`, weight: key ? (m === '禄' || m === '忌' ? 9 : 7) : m === '禄' || m === '忌' ? 5 : 3, keys: [] });
    }
  }
  return out.sort((x, y) => y.weight - x.weight);
}

// 吠陀：月亮星座距离、金星火星互动、对方上升落在我盘的哪宫。
const dist = (from: number, to: number) => ((to - from + 12) % 12) + 1;
const TOPIC = ['', '本人', '钱财和家庭', '兄弟和沟通', '家和内心', '恋爱和子女', '日常和健康', '婚姻伴侣', '变动和隐秘', '信仰和远方', '事业地位', '收入和朋友', '花费和独处'];

export function vedicCompat(va: VedicChart, vb: VedicChart, pa: Person, pb: Person): Relation[] {
  const out: Relation[] = [];
  const by = (c: VedicChart, id: string) => c.planets.find((p) => p.id === id)!;
  const d = dist(va.moon.sign, vb.moon.sign);
  const back = dist(vb.moon.sign, va.moon.sign);
  const tone = d === 1 ? '同一星座，情绪节奏一致，容易懂对方' : d === 7 ? '对冲星座，互补、互相吸引，也有拉扯' : [5, 9].includes(d) ? '互为 5/9（三方），情感和谐、相处轻松' : [3, 11].includes(d) || [3, 11].includes(back) ? '互为 3/11，友好、合得来' : [4, 10].includes(d) ? '互为 4/10，有责任感但相处偏严肃' : '互为 2/12 或 6/8，情绪上容易错位，需要多沟通';
  out.push({ title: `月亮 ${SIGNS[va.moon.sign]} × ${SIGNS[vb.moon.sign]}`, text: `吠陀合盘最看月亮。${pa.name}月亮在${SIGNS[va.moon.sign]}，${pb.name}月亮在${SIGNS[vb.moon.sign]}，${tone}。`, weight: 10, keys: [] });

  for (const [X, Y, px, py] of [[va, vb, pa, pb], [vb, va, pb, pa]] as const) {
    const [ven, mar] = [by(X, 'venus'), by(Y, 'mars')];
    const k = dist(ven.sign, mar.sign);
    if (k === 1 || k === 7) out.push({ title: `${px.name}的金星 × ${py.name}的火星`, text: `${px.name}的金星和${py.name}的火星${k === 1 ? '同在' : '对冲于'}${SIGNS[ven.sign]}${k === 7 ? `与${SIGNS[mar.sign]}` : ''}，异性吸引力强。`, weight: 7, keys: [] });
    if (X.lagna && Y.lagna) {
      const h = dist(X.lagna.sign, Y.lagna.sign);
      out.push({ title: `${py.name}的上升落${px.name}第${h}宫`, text: `${py.name}上升${SIGNS[Y.lagna.sign]}，落在${px.name}盘的第${h}宫（${TOPIC[h]}）。${h === 7 ? '落第7宫，对方就是你盘里伴侣的样子。' : h === 1 ? '同一上升，气质相近。' : `${py.name}在${px.name}生活里多和「${TOPIC[h]}」相关。`}`, weight: h === 7 ? 8 : 5, keys: [] });
    }
    const moonInto = dist(X.baseSign, Y.moon.sign);
    out.push({ title: `${py.name}的月亮落${px.name}第${moonInto}宫`, text: `${py.name}的月亮（情绪和需要）落在${px.name}盘的第${moonInto}宫（${TOPIC[moonInto]}），${py.name}的情绪最容易牵动${px.name}的这一块。`, weight: [1, 5, 7].includes(moonInto) ? 6 : 3, keys: [] });
  }
  const names = (c: VedicChart, id: string) => PLANET_NAMES[id as keyof typeof PLANET_NAMES] + SIGNS[by(c, id).sign];
  out.push({ title: '金星火星对照', text: `${pa.name}：${names(va, 'venus')}、${names(va, 'mars')}；${pb.name}：${names(vb, 'venus')}、${names(vb, 'mars')}。金星看怎么爱、喜欢什么，火星看怎么追求、怎么表达欲望。`, weight: 2, keys: [] });
  return out.sort((x, y) => y.weight - x.weight);
}
