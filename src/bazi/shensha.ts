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

  return [...hits.entries()].map(([name, w]) => ({ name, where: [...w], text: MEANING[name] }));
}

export const SHENSHA_NOTE = '神煞只作旁证，论命以日主旺衰、格局、用神为主。';
export function shenShaText(name: string): string | undefined {
  return MEANING[name];
}
