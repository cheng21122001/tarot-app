import type { BaziChart } from './chart';
import { GAN_HE, pair, WX } from './relations';
import { tiaoHou as tiaoHouOf } from './tiaohou';

// 日主身强身弱与喜忌：扶抑为主、调候为辅。
// 计分：天干每字 1 分；地支按藏干本气 0.6、中气 0.3、余气 0.1 分摊，月支整体乘 3（月令最重），其余地支乘 1.5。
// 生我、同我的算帮扶，其余算克泄耗。

const SHENG: Record<string, string> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const KE: Record<string, string> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
const shengMe = (wx: string) => Object.keys(SHENG).find((k) => SHENG[k] === wx)!;
const keMe = (wx: string) => Object.keys(KE).find((k) => KE[k] === wx)!;
const HID_W = [0.6, 0.3, 0.1];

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
  let total = 0;
  const helpers: string[] = [];
  for (const p of c.pillars) {
    if (p.label !== '日柱') {
      total += 1;
      if (helps(WX[p.gan])) {
        help += 1;
        helpers.push(`${p.label.replace('柱', '干')}${p.gan}`);
      }
    }
    const zw = p.label === '月柱' ? 3 : 1.5;
    const ws = HID_W.slice(0, p.hidden.length);
    const sum = ws.reduce((a, b) => a + b, 0);
    p.hidden.forEach((h, k) => {
      const w = (zw * ws[k]) / sum;
      total += w;
      if (helps(WX[h.gan])) help += w;
    });
  }
  const ratio = help / total;
  const month = c.pillars[1];
  const monthWx = WX[month.hidden[0].gan];
  const deLing = helps(monthWx);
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
    deLing ? `得令（${z}月${monthWx}当令，${monthWx === me ? '同我' : '生我'}）` : `失令（${z}月${monthWx}当令，${monthWx === SHENG[me] ? '泄我' : monthWx === KE[me] ? '耗我' : '克我'}）`,
    roots.length ? `得地（在${roots.join('、')}有根）` : '不得地（地支无根）',
    helpers.length ? `得势（天干有${helpers.join('、')}帮扶）` : '不得势（天干无印比帮扶）',
  ];
  // 各类十神的力量（同样按天干 1、地支藏干分摊、月支加重）
  const roleOf = (wx: string) => (wx === me ? '比劫' : wx === yin ? '印' : wx === SHENG[me] ? '食伤' : wx === KE[me] ? '财' : '官杀');
  const score: Record<string, number> = { 比劫: 0, 印: 0, 食伤: 0, 财: 0, 官杀: 0 };
  for (const p of c.pillars) {
    if (p.label !== '日柱') score[roleOf(WX[p.gan])] += 1;
    const zw = p.label === '月柱' ? 3 : 1.5;
    const ws = HID_W.slice(0, p.hidden.length);
    const sum = ws.reduce((a, b) => a + b, 0);
    p.hidden.forEach((h, k) => (score[roleOf(WX[h.gan])] += (zw * ws[k]) / sum));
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
