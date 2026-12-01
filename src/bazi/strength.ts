import type { BaziChart } from './chart';
import { GAN_HE, pair, WX } from './relations';
import { tiaoHou as tiaoHouOf } from './tiaohou';

// 日主身强身弱与喜忌：扶抑为主、调候为辅。
// 按《滴天髓》的三得判断：得令（日主在季节旺相，加上月令本气是否帮我，合计最重）、得地（地支本气是同类或印 1.5 分，中气余气 0.5 分）、
// 得势（天干每个印比 1 分）。对面只算月令本气（3 分）、其余地支本气（1.5 分）和天干（1 分）里克泄耗的字，
// 地支里的中气余气不算对面——它们是杂质，不该把人往弱里拉。
// 旧算法把中气余气也算进对面、月令按比例拆，帮扶只占五行里的两类，结果几乎每张盘都偏弱。

const SHENG: Record<string, string> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const KE: Record<string, string> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
const shengMe = (wx: string) => Object.keys(SHENG).find((k) => SHENG[k] === wx)!;
const keMe = (wx: string) => Object.keys(KE).find((k) => KE[k] === wx)!;
// 当旺之气：寅卯木、巳午火、申酉金、亥子水，辰未戌丑四季月土旺。季月另带前一季的余气。
const SEASON: Record<string, string> = { 寅: '木', 卯: '木', 辰: '土', 巳: '火', 午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水', 子: '水', 丑: '土' };
const YU_QI: Record<string, string> = { 辰: '木', 未: '火', 戌: '金', 丑: '水' };
const SEASON_NAME: Record<string, string> = { 寅: '春', 卯: '春', 辰: '春', 巳: '夏', 午: '夏', 未: '夏', 申: '秋', 酉: '秋', 戌: '秋', 亥: '冬', 子: '冬', 丑: '冬' };

export interface Strength {
  level: '身强' | '偏强' | '偏弱' | '身弱';
  ratio: number; // 帮扶占比
  deLing: boolean;
  roots: string[]; // 有根的地支
  helpers: string[]; // 天干帮扶的字
  xi: { wx: string; role: string }[];
  ji: { wx: string; role: string }[];
  tiaoHou: string; // 调候提示，可能为空
  yong: { wx: string; role: string; status: string; text: string };
  text: string;
}

export function riZhuStrength(c: BaziChart): Strength {
  const day = c.pillars[2].gan;
  const me = WX[day];
  const yin = shengMe(me);
  const helps = (wx: string) => wx === me || wx === yin;
  let help = 0;
  let against = 0;
  const helpers: string[] = [];
  for (const p of c.pillars) {
    if (p.label !== '日柱') {
      if (helps(WX[p.gan])) {
        help += 1;
        helpers.push(`${p.label.replace('柱', '干')}${p.gan}`);
      } else against += 1;
    }
    // 月令本气 1.5、其余地支本气 1.5；月令另外按季节旺衰计分（见下）
    p.hidden.forEach((h, k) => {
      if (k === 0) {
        if (helps(WX[h.gan])) help += 1.5;
        else against += 1.5;
      } else if (helps(WX[h.gan])) help += 0.5;
    });
  }
  // 得令看日主在出生月的旺相休囚死（季月土旺），季月里如果日主是上一季的当旺之气，再加 1 分余气。
  // 旺 2 分、相 1.5 分算帮扶，休不计，囚、死 1.5 分算对面。只看月令本气会把未月的丙火当成完全失令。
  const month = c.pillars[1];
  const monthWx = WX[month.hidden[0].gan];
  const season = SEASON[month.zhi];
  const state = season === me ? '旺' : SHENG[season] === me ? '相' : SHENG[me] === season ? '休' : KE[me] === season ? '囚' : '死';
  if (state === '旺') help += 2;
  else if (state === '相') help += 1.5;
  else if (state !== '休') against += 1.5;
  const yuQi = YU_QI[month.zhi] === me; // 季月里日主是上一季当旺之气，还有余气
  if (yuQi) help += 1;
  const total = help + against;
  const ratio = help / total;
  const deLing = state === '旺' || state === '相' || yuQi;
  const roots = c.pillars.filter((p) => p.hidden.some((h) => WX[h.gan] === me)).map((p) => `${p.label.replace('柱', '支')}${p.zhi}`);
  const level: Strength['level'] = ratio >= 0.6 ? '身强' : ratio >= 0.5 ? '偏强' : ratio >= 0.38 ? '偏弱' : '身弱';
  const strong = ratio >= 0.5;

  const shi = SHENG[me];
  const cai = KE[me];
  const guan = keMe(me);
  const list = (pairs: [string, string][]) => pairs.map(([wx, role]) => ({ wx, role }));
  const xi = strong ? list([[shi, '食伤'], [cai, '财'], [guan, '官杀']]) : list([[yin, '印'], [me, '比劫']]);
  const ji = strong ? list([[yin, '印'], [me, '比劫']]) : list([[shi, '食伤'], [cai, '财'], [guan, '官杀']]);

  // 调候：夏月（巳午未）燥热喜水，冬月（亥子丑）寒冷喜火
  const z = month.zhi;
  const th = tiaoHouOf(c);
  const extreme = '巳午未亥子丑'.includes(z);
  const clash = th.gans.filter((g) => ji.some((x) => x.wx === WX[g]));
  const tiaoHou = `${th.text}${clash.length ? `调候用的${clash.join('、')}正是扶抑的忌神，${extreme ? `${z}月寒暖燥湿偏重，以调候为先，${clash.join('、')}少量可用` : `${z}月不算极寒极热，以扶抑为先，${clash.join('、')}宜少`}。` : ''}`;

  const why = [
    `${deLing ? '得令' : '失令'}（生在${SEASON_NAME[z]}季${z}月，${season}当旺，${me}${state}${yuQi ? `，但${z}月还带${me}的余气` : ''}${helps(monthWx) ? `，月令本气${monthWx}也帮我` : `，月令本气${monthWx}${monthWx === SHENG[me] ? '泄我' : monthWx === KE[me] ? '耗我' : '克我'}`}）`,
    roots.length ? `得地（在${roots.join('、')}有根）` : '不得地（地支无根）',
    helpers.length ? `得势（天干有${helpers.join('、')}帮扶）` : '不得势（天干无印比帮扶）',
  ];
  // 各类十神的力量（和强弱同一套计分：天干 1，地支本气 1.5、月令本气 3，中气余气 0.5）
  const roleOf = (wx: string) => (wx === me ? '比劫' : wx === yin ? '印' : wx === SHENG[me] ? '食伤' : wx === KE[me] ? '财' : '官杀');
  const score: Record<string, number> = { 比劫: 0, 印: 0, 食伤: 0, 财: 0, 官杀: 0 };
  for (const p of c.pillars) {
    if (p.label !== '日柱') score[roleOf(WX[p.gan])] += 1;
    p.hidden.forEach((h, k) => (score[roleOf(WX[h.gan])] += k === 0 ? (p.label === '月柱' ? 3 : 1.5) : 0.5));
  }
  const top = (keys: string[]) => keys.slice().sort((a, b) => score[b] - score[a])[0];
  let yongRole: string;
  let yongWhy: string;
  if (!strong) {
    const heavy = top(['食伤', '财', '官杀']);
    if (heavy === '财') [yongRole, yongWhy] = ['比劫', '身弱财多，用比劫帮身担财'];
    else if (heavy === '官杀') [yongRole, yongWhy] = ['印', '身弱官杀重，用印化杀生身'];
    else [yongRole, yongWhy] = ['印', '身弱食伤泄气重，用印制食伤、生身'];
  } else if (score['印'] > score['比劫']) [yongRole, yongWhy] = ['财', '身强印多，用财制印'];
  else if (score['官杀'] > 0.5) [yongRole, yongWhy] = ['官杀', '身强比劫多，用官杀制比劫'];
  else [yongRole, yongWhy] = ['食伤', '身强比劫多又无官杀，用食伤泄秀'];
  const yongWx = yongRole === '比劫' ? me : yongRole === '印' ? yin : yongRole === '食伤' ? SHENG[me] : yongRole === '财' ? KE[me] : keMe(me);
  const others = c.pillars.filter((p) => p.label !== '日柱');
  const tou = others.filter((p) => WX[p.gan] === yongWx);
  const rootZhi = c.pillars.filter((p) => p.hidden.some((h) => WX[h.gan] === yongWx)).map((p) => `${p.label.replace('柱', '支')}${p.zhi}`);
  const killer = others.filter((p) => WX[p.gan] === keMe(yongWx)).map((p) => `${p.label.replace('柱', '干')}${p.gan}`);
  const heGone = tou.filter((p) => c.pillars.some((q) => q !== p && pair(p.gan, q.gan, GAN_HE))).map((p) => p.gan);
  const touText = tou.length ? `天干透出${tou.map((p) => `${p.label.replace('柱', '干')}${p.gan}`).join('、')}` : '天干不透';
  const rootText = rootZhi.length ? `在${rootZhi.join('、')}有根` : '地支无根';
  let status: string;
  if (tou.length && rootZhi.length) status = '用神有力';
  else if (tou.length) status = '用神透而无根，力量浮';
  else if (rootZhi.length) status = '用神藏而不透，要等岁运引出';
  else status = '盘中缺用神，全靠岁运补';
  const harm = [killer.length ? `受${killer.join('、')}克` : '', heGone.length ? `${heGone.join('、')}被合住` : ''].filter(Boolean);
  if (harm.length && status === '用神有力') status = '用神有根但受制';
  const yongText = `用神取${yongWx}（${yongRole}）：${yongWhy}。${touText}，${rootText}${harm.length ? `，${harm.join('，')}` : ''}，${status}。`;
  const yong = { wx: yongWx, role: yongRole, status, text: yongText };

  const fmt = (xs: { wx: string; role: string }[]) => xs.map((x) => `${x.wx}（${x.role}）`).join('、');
  const text = `${day}${me}日主${level}：${why.join('，')}，帮扶约占${Math.round(ratio * 100)}%。${strong ? '身强宜克泄耗' : '身弱宜生扶'}，喜${fmt(xi)}，忌${fmt(ji)}。${tiaoHou}${yongText}`;
  return { level, ratio, deLing, roots, helpers, xi, ji, tiaoHou, yong, text };
}

// 大运、流年、流月的喜忌：天干五行和地支本气五行各算一次（地支稍重），落在喜神 +1、忌神 -1，碰到用神再加半分。
const ZHI_BEN: Record<string, string> = { 子: '癸', 丑: '己', 寅: '甲', 卯: '乙', 辰: '戊', 巳: '丙', 午: '丁', 未: '己', 申: '庚', 酉: '辛', 戌: '戊', 亥: '壬' };
export function xiJiOf(st: Strength, gz: string): '喜' | '忌' | '平' {
  const xi = st.xi.map((x) => x.wx);
  const ji = st.ji.map((x) => x.wx);
  const part = (wx: string, w: number) => (xi.includes(wx) ? w : ji.includes(wx) ? -w : 0) + (wx === st.yong.wx ? 0.5 : 0);
  const v = part(WX[gz[0]], 1) + part(WX[ZHI_BEN[gz[1]]], 1.2);
  return v > 0.3 ? '喜' : v < -0.3 ? '忌' : '平';
}
