import { LunarUtil } from 'lunar-javascript';
import type { BaziChart } from './chart';

// 八字神煞。查法依 jinchenma94/bazi-skill（MIT）的神煞表；解释是这里另写的白话，只讲关联的人事，不分吉凶。
// 神煞只作旁证，论命以日主旺衰、格局、用神为主。

export interface ShenSha {
  name: string;
  where: string[]; // 命中的位置，如「年支丑」
  text: string;
}

// 只写每个神煞传统上关联哪类人事，不写吉凶。
const MEANING: Record<string, string> = {
  天乙贵人: '关联贵人、长辈、上司这类会出手相帮的人。',
  天德: '按月支查的德星，传统上关联德行和化解。',
  月德: '按月支查的德星，和天德相近。',
  文昌: '关联读书、考试、文书。',
  学堂: '关联读书和学习。',
  词馆: '关联文采、口才、写作。',
  将星: '关联领导、威望、掌权。',
  华盖: '关联艺术、宗教、玄学，也关联独处。',
  驿马: '关联奔波、迁移、出行。',
  天医: '关联医药和疗愈。',
  禄神: '关联衣食俸禄、收入来源。',
  金舆: '关联车马和配偶。',
  羊刃: '关联刚烈的性子和刀刃、伤灾。',
  劫煞: '关联破财、小人、果断。',
  灾煞: '关联意外和灾伤。',
  亡神: '关联城府和遗失耗散。',
  桃花: '关联异性缘和魅力。',
  孤辰: '关联孤独和六亲缘分，男命看得多。',
  寡宿: '关联清冷和六亲缘分，女命看得多。',
  元辰: '关联破耗和被拖累。',
  血刃: '关联血光、手术。',
  太极: '关联玄学、哲理和钻研，按年干、日干查地支。',
  德秀: '按月支三合局查天干，关联品行和才学。',
  福星: '按年干、日干查地支，关联福分和衣食。',
  国印: '按年干、日干查地支，关联印信、公职和文书。',
  红艳: '按日干查地支，关联情感和风情。',
  月德合: '和月德相合的天干，与月德同看。',
  勾绞: '按年支前三位、后三位查，关联牵扯和口舌。',
  空亡: '日柱所在这一旬轮空的两个地支。',
  天罗: '年柱纳音属火见戌亥，关联困阻和牵绊。',
  地网: '年柱纳音属水、土见辰巳，关联困阻和牵绊。',
  十恶大败: '指十个特定的日柱，这些日子的禄落在空亡，关联钱财聚散。',
  童子: '按出生季节和年柱纳音查日支、时支，民间说法，关联体质和婚缘早晚。',
};

const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const SAN_HE: Record<string, string> = { 申: '水', 子: '水', 辰: '水', 寅: '火', 午: '火', 戌: '火', 巳: '金', 酉: '金', 丑: '金', 亥: '木', 卯: '木', 未: '木' };
const byGroup = (table: Record<string, string>) => (z: string) => table[SAN_HE[z]];

const tab = (s: string) => Object.fromEntries([...'甲乙丙丁戊己庚辛壬癸'].map((g, i) => [g, s[i]])) as Record<string, string>;
const multi = (s: string) => Object.fromEntries(s.split(' ').map((x, i) => ['甲乙丙丁戊己庚辛壬癸'[i], x])) as Record<string, string>;
const GUI = multi('丑未 子申 亥酉 亥酉 丑未 子申 丑未寅午 寅午 卯巳 卯巳');
const CHANG = tab('巳午申酉申酉亥子寅卯');
const TAI_JI = multi('子午 子午 卯酉 卯酉 辰戌丑未 辰戌丑未 寅亥 寅亥 巳申 巳申');
const FU_XING = multi('寅子 卯丑 寅子 亥 申 未 午 巳 辰 卯丑');
const GUO_YIN = tab('戌亥丑寅丑寅辰巳未申');
const CI_GUAN = multi('庚寅 辛卯 乙巳 戊午 丁巳 庚午 壬申 癸酉 癸亥 壬戌');
const LU = tab('寅卯巳午巳午申酉亥子');
const JIN_YU = tab('辰巳未申未申戌亥丑寅');
const YANG_REN = tab('卯寅午巳午巳酉子子亥');
const HONG_YAN = tab('午午寅未辰辰戌酉子申');
const TIAN_DE: Record<string, string> = { 寅: '丁', 卯: '申', 辰: '壬', 巳: '辛', 午: '亥', 未: '甲', 申: '癸', 酉: '寅', 戌: '丙', 亥: '乙', 子: '己', 丑: '庚' };
const GAN_HE: Record<string, string> = { 甲: '己', 乙: '庚', 丙: '辛', 丁: '壬', 戊: '癸', 己: '甲', 庚: '乙', 辛: '丙', 壬: '丁', 癸: '戊' };
// 德秀：月支三合局 → 德、秀的天干
const DE_XIU: Record<string, string> = { 火: '丙丁戊癸', 水: '壬癸戊己丙辛甲', 金: '庚辛乙', 木: '甲乙丁壬' };
// 学堂：纳音五行的长生位，水土同宫
const NA_YIN_SHENG: Record<string, string> = { 木: '亥', 火: '寅', 土: '申', 金: '巳', 水: '申' };
const SHI_E = ['甲辰', '乙巳', '丙申', '丁亥', '戊戌', '己丑', '庚辰', '辛巳', '壬申', '癸亥'];

// 一柱（四柱里的，或大运、流年、流月、流日）带哪些神煞。都以本命四柱为准来查；natal 传柱名时，加上只在本命里论的几个。
// by 是靠天干还是地支命中的。
export function shaOf(c: BaziChart, gz: string, natal?: string): { name: string; by: '干' | '支' }[] {
  const [gan, zhi] = gz;
  const P = c.pillars;
  const [yg, yz] = [P[0].gan, P[0].zhi];
  const [dg, dz] = [P[2].gan, P[2].zhi];
  const mz = P[1].zhi;
  const at = (z: string, n: number) => ZHI[(ZHI.indexOf(z) + n + 12) % 12];
  const gans = [yg, dg];
  const zhis = [yz, dz];
  const naYin = [P[0].naYin, P[2].naYin].map((x) => x.slice(-1));
  const out: { name: string; by: '干' | '支' }[] = [];
  const z = (name: string, hit: boolean) => hit && out.push({ name, by: '支' });
  const g = (name: string, hit: boolean) => hit && out.push({ name, by: '干' });
  const group = (t: Record<string, string>) => zhis.some((x) => byGroup(t)(x) === zhi);

  z('天乙贵人', gans.some((x) => GUI[x].includes(zhi)));
  const td = TIAN_DE[mz];
  if (ZHI.includes(td)) z('天德', zhi === td);
  else g('天德', gan === td);
  const yd = byGroup({ 火: '丙', 水: '壬', 木: '甲', 金: '庚' })(mz);
  g('月德', gan === yd);
  g('月德合', gan === GAN_HE[yd]);
  z('太极', gans.some((x) => TAI_JI[x].includes(zhi)));
  z('福星', gans.some((x) => FU_XING[x].includes(zhi)));
  g('德秀', byGroup(DE_XIU)(mz).includes(gan));
  z('国印', gans.some((x) => GUO_YIN[x] === zhi));
  z('文昌', gans.some((x) => CHANG[x] === zhi));
  z('学堂', naYin.some((x) => NA_YIN_SHENG[x] === zhi));
  z('词馆', gans.some((x) => CI_GUAN[x] === gz));
  z('禄神', LU[dg] === zhi);
  z('金舆', JIN_YU[dg] === zhi);
  z('羊刃', YANG_REN[dg] === zhi);
  z('红艳', HONG_YAN[dg] === zhi);
  z('将星', group({ 火: '午', 水: '子', 金: '酉', 木: '卯' }));
  z('华盖', group({ 火: '戌', 水: '辰', 金: '丑', 木: '未' }));
  z('驿马', group({ 火: '申', 水: '寅', 金: '亥', 木: '巳' }));
  z('桃花', group({ 火: '卯', 水: '酉', 金: '午', 木: '子' }));
  z('劫煞', group({ 水: '巳', 火: '亥', 金: '寅', 木: '申' }));
  z('灾煞', group({ 水: '午', 火: '子', 金: '卯', 木: '酉' }));
  z('亡神', group({ 水: '亥', 火: '巳', 金: '申', 木: '寅' }));
  // 按年支：孤辰寡宿、勾绞
  const season = '亥子丑'.includes(yz) ? 0 : '寅卯辰'.includes(yz) ? 1 : '巳午未'.includes(yz) ? 2 : 3;
  z('孤辰', '寅巳申亥'[season] === zhi);
  z('寡宿', '戌丑辰未'[season] === zhi);
  z('勾绞', at(yz, 3) === zhi || at(yz, -3) === zhi);
  // 元辰：阳男阴女取冲前一位，阴男阳女取冲后一位；不计年支
  const yangYear = '甲丙戊庚壬'.includes(yg);
  z('元辰', natal !== '年柱' && at(yz, 6 + (yangYear === (c.genderText === '男') ? 1 : -1)) === zhi);
  z('天医', at(mz, -1) === zhi);
  z('血刃', at(mz, 4) === zhi); // 寅午、卯未……月支往后数四位
  z('空亡', c.kongWang.includes(zhi) && natal !== '日柱');

  if (natal) {
    z('天罗', naYin[0] === '火' && '戌亥'.includes(zhi));
    z('地网', '水土'.includes(naYin[0]) && '辰巳'.includes(zhi));
    z('十恶大败', natal === '日柱' && SHI_E.includes(gz));
    const t = '寅卯辰申酉戌'.includes(mz) ? '寅子' : '卯未辰';
    const n = { 金: '午卯', 木: '午卯', 水: '酉戌', 火: '酉戌', 土: '辰巳' }[naYin[0]] ?? '';
    z('童子', (natal === '日柱' || natal === '时柱') && (t + n).includes(zhi));
  }
  return out;
}

export function shenSha(c: BaziChart): ShenSha[] {
  const hits = new Map<string, string[]>();
  for (const p of c.pillars) {
    for (const x of shaOf(c, p.gan + p.zhi, p.label)) {
      hits.set(x.name, [...(hits.get(x.name) ?? []), `${p.label[0]}${x.by}${x.by === '干' ? p.gan : p.zhi}`]);
    }
  }
  return [...hits.entries()].map(([name, where]) => ({ name, where, text: MEANING[name] }));
}

export const naYinOf = (gz: string): string => LunarUtil.NAYIN[gz] ?? '';

export const SHENSHA_NOTE = '神煞只作旁证，论命以日主旺衰、格局、用神为主。';
export function shenShaText(name: string): string | undefined {
  return MEANING[name];
}
export const shenShaEntries = (): [string, string][] => Object.entries(MEANING);
