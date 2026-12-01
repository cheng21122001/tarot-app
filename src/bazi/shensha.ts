import type { BaziChart } from './chart';

// 八字神煞。查法依 jinchenma94/bazi-skill（MIT）的神煞表；解释是这里另写的白话。
// 神煞只作旁证，论命以日主旺衰、格局、用神为主。

export interface ShenSha {
  name: string;
  luck: '吉' | '凶' | '中性';
  where: string[]; // 命中的位置，如「年支丑」
  text: string;
}

const MEANING: Record<string, [ShenSha['luck'], string]> = {
  天乙贵人: ['吉', '最吉的贵人星。遇到难处容易有人相助，得长辈、上司提携。'],
  天德: ['吉', '逢凶化吉，心地善良，一生少大灾。'],
  月德: ['吉', '和天德相近，主化解灾厄、性情温和。'],
  文昌: ['吉', '聪明好学，利考试、文书和学业。'],
  学堂: ['吉', '读书缘好，学习能力强。'],
  词馆: ['吉', '有文采和口才，利写作、学术。'],
  将星: ['吉', '有领导力和威望，能服众、掌权。'],
  华盖: ['中性', '孤高聪慧，有艺术、宗教、玄学的缘分，也主内心孤独。'],
  驿马: ['中性', '奔波、迁移、出行多，利在外地发展。'],
  天医: ['吉', '和医药、疗愈有缘，生病容易遇到好医生。'],
  禄神: ['吉', '衣食俸禄，有稳定的收入来源。'],
  金舆: ['吉', '富贵安稳，得配偶相助，有车马之福。'],
  羊刃: ['中性', '性格刚烈、有魄力，也容易冲动、有伤灾。身弱时羊刃反而帮身。'],
  劫煞: ['凶', '容易遇到意外破财、小人，也主行事果断。'],
  灾煞: ['凶', '主意外灾伤，出行和做事宜谨慎。'],
  亡神: ['凶', '心思深、城府重，也主遗失和耗散。'],
  桃花: ['中性', '异性缘好、有魅力；多了容易有感情纠葛。'],
  孤辰: ['凶', '性情偏孤独，和六亲缘分较薄，男命更明显。'],
  寡宿: ['凶', '性情偏清冷，和六亲缘分较薄，女命更明显。'],
  元辰: ['凶', '主破耗、不顺，容易被人拖累。'],
  血刃: ['凶', '主血光、手术，宜注意安全和身体。'],
};

const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const SAN_HE: Record<string, string> = { 申: '水', 子: '水', 辰: '水', 寅: '火', 午: '火', 戌: '火', 巳: '金', 酉: '金', 丑: '金', 亥: '木', 卯: '木', 未: '木' };
const byGroup = (table: Record<string, string>) => (z: string) => table[SAN_HE[z]];

export function shenSha(c: BaziChart): ShenSha[] {
  const P = c.pillars;
  const [yg, yz] = [P[0].gan, P[0].zhi];
  const [dg, dz] = [P[2].gan, P[2].zhi];
  const mz = P[1].zhi;
  const hits = new Map<string, Set<string>>();
  const add = (name: string, where: string) => hits.set(name, (hits.get(name) ?? new Set()).add(where));
  const zhiAt = (targets: string[], name: string, skip?: string) => P.forEach((p) => p.label !== skip && targets.includes(p.zhi) && add(name, `${p.label.replace('柱', '支')}${p.zhi}`));
  const ganAt = (target: string, name: string) => P.forEach((p) => p.gan === target && add(name, `${p.label.replace('柱', '干')}${p.gan}`));

  // 按年干或日干查地支
  const GUI: Record<string, string> = { 甲: '丑未', 戊: '丑未', 乙: '子申', 己: '子申', 丙: '亥酉', 丁: '亥酉', 壬: '卯巳', 癸: '卯巳', 庚: '丑未寅午', 辛: '寅午' };
  const CHANG: Record<string, string> = { 甲: '巳', 乙: '午', 丙: '申', 丁: '酉', 戊: '申', 己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯' };
  for (const g of new Set([yg, dg])) {
    zhiAt([...GUI[g]], '天乙贵人');
    zhiAt([CHANG[g]], '文昌');
  }
  // 按日干查地支
  const tab = (s: string) => Object.fromEntries([...'甲乙丙丁戊己庚辛壬癸'].map((g, i) => [g, s[i]]));
  zhiAt([tab('亥午寅酉寅酉巳子申卯')[dg]], '学堂');
  zhiAt([tab('寅卯巳午巳午申酉亥子')[dg]], '词馆');
  zhiAt([tab('寅卯巳午巳午申酉亥子')[dg]], '禄神');
  zhiAt([tab('辰巳未申未申戌亥丑寅')[dg]], '金舆');
  zhiAt([tab('卯寅午巳午巳酉子子亥')[dg]], '羊刃');
  // 按月支
  const TIANDE: Record<string, string> = { 寅: '丁', 卯: '申', 辰: '壬', 巳: '辛', 午: '亥', 未: '甲', 申: '癸', 酉: '寅', 戌: '丙', 亥: '乙', 子: '己', 丑: '庚' };
  const td = TIANDE[mz];
  if (ZHI.includes(td)) zhiAt([td], '天德');
  else ganAt(td, '天德');
  ganAt(byGroup({ 火: '丙', 水: '壬', 木: '甲', 金: '庚' })(mz), '月德');
  zhiAt([ZHI[(ZHI.indexOf(mz) + 11) % 12]], '天医');
  zhiAt([ZHI[(ZHI.indexOf(mz) + 4) % 12]], '血刃'); // 寅午、卯未……月支往后数四位
  // 按年支或日支三合
  for (const z of new Set([yz, dz])) {
    zhiAt([byGroup({ 火: '午', 水: '子', 金: '酉', 木: '卯' })(z)], '将星');
    zhiAt([byGroup({ 火: '戌', 水: '辰', 金: '丑', 木: '未' })(z)], '华盖');
    zhiAt([byGroup({ 火: '申', 水: '寅', 金: '亥', 木: '巳' })(z)], '驿马');
    zhiAt([byGroup({ 水: '巳', 火: '亥', 金: '寅', 木: '申' })(z)], '劫煞');
    zhiAt([byGroup({ 水: '午', 火: '子', 金: '卯', 木: '酉' })(z)], '灾煞');
    zhiAt([byGroup({ 水: '亥', 火: '巳', 金: '申', 木: '寅' })(z)], '亡神');
    zhiAt([byGroup({ 火: '卯', 水: '酉', 金: '午', 木: '子' })(z)], '桃花');
  }
  // 按年支：孤辰寡宿
  const season = '亥子丑'.includes(yz) ? 0 : '寅卯辰'.includes(yz) ? 1 : '巳午未'.includes(yz) ? 2 : 3;
  zhiAt(['寅巳申亥'[season]], '孤辰');
  zhiAt(['戌丑辰未'[season]], '寡宿');
  // 元辰：阳男阴女取冲前一位，阴男阳女取冲后一位；不计年支
  const yangYear = '甲丙戊庚壬'.includes(yg);
  const male = c.genderText === '男';
  const chong = (ZHI.indexOf(yz) + 6) % 12;
  const yuan = ZHI[(chong + (yangYear === male ? 1 : 11)) % 12];
  zhiAt([yuan], '元辰', '年柱');

  return [...hits.entries()].map(([name, w]) => ({ name, luck: MEANING[name][0], where: [...w], text: MEANING[name][1] }));
}

export const SHENSHA_NOTE = '神煞只作旁证，论命以日主旺衰、格局、用神为主。';
export function shenShaText(name: string): string | undefined {
  return MEANING[name]?.[1];
}
