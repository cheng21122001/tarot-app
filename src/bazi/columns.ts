import { Solar } from 'lunar-javascript';
import { ganWuXing, shiShen, type BaziChart, type WuXing, WU_XING_ORDER } from './chart';
import { naYinOf, shaOf } from './shensha';

// 把四柱、大运、流年、流月、流日都整理成同一种「列」，排成一张对齐的大表。

const GANS = '甲乙丙丁戊己庚辛壬癸';
const ZHIS = '子丑寅卯辰巳午未申酉戌亥';
export const HIDDEN: Record<string, string> = { 子: '癸', 丑: '己癸辛', 寅: '甲丙戊', 卯: '乙', 辰: '戊乙癸', 巳: '丙庚戊', 午: '丁己', 未: '己丁乙', 申: '庚壬戊', 酉: '辛', 戌: '戊辛丁', 亥: '壬甲' };
const CHANG_SHENG = '亥午寅酉寅酉巳子申卯'; // 甲到癸各自的长生位
const STAGES = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养'];

// 某天干在某地支的十二长生：阳干顺数，阴干逆数。
export function stageOf(gan: string, zhi: string): string {
  const g = GANS.indexOf(gan);
  const d = ZHIS.indexOf(zhi) - ZHIS.indexOf(CHANG_SHENG[g]);
  return STAGES[(((g % 2 === 0 ? d : -d) % 12) + 12) % 12];
}

const SHORT: Record<string, string> = { 比肩: '比', 劫财: '劫', 食神: '食', 伤官: '伤', 偏财: '才', 正财: '财', 七杀: '杀', 正官: '官', 偏印: '枭', 正印: '印' };
export const shortSs = (dayGan: string, gan: string) => SHORT[shiShen(dayGan, gan)];
export const zhiSs = (dayGan: string, zhi: string) => shortSs(dayGan, HIDDEN[zhi][0]);

export interface Column {
  label: string; // 年柱、大运、流日……
  gz: string; // 空字符串表示这一列暂时没有（未起运）
  star: string; // 主星：天干十神，日柱为「日主」
  hidden: { gan: string; ss: string }[];
  stage: string; // 地势：日主在这个地支的长生状态
  self: string; // 自坐：这一柱天干在自己地支的长生状态
  naYin: string;
  sha: string[];
}

export function columnOf(c: BaziChart, label: string, gz: string, natal = false): Column {
  if (!gz) return { label, gz, star: '', hidden: [], stage: '', self: '', naYin: '', sha: [] };
  const day = c.pillars[2].gan;
  return {
    label,
    gz,
    star: natal && label === '日柱' ? '日主' : shiShen(day, gz[0]),
    hidden: [...HIDDEN[gz[1]]].map((gan) => ({ gan, ss: shiShen(day, gan) })),
    stage: stageOf(day, gz[1]),
    self: stageOf(gz[0], gz[1]),
    naYin: naYinOf(gz),
    sha: shaOf(c, gz, natal ? label : undefined).map((x) => x.name),
  };
}

export const natalColumns = (c: BaziChart) => c.pillars.map((p) => columnOf(c, p.label, p.gan + p.zhi, true));

// 第 k 个流月里的每一天，从节气当天到下一个节气前一天。
export function daysOf(c: BaziChart, k: number): { date: Date; label: string; gz: string }[] {
  const at = (i: number): Date => {
    // 十二格流月从二月（立春）排到次年一月（小寒）；再往后一格是次年立春，用 2/4 近似会差一天，所以直接找节。
    if (i < 12) {
      const [m, d] = c.liuYue[i].start.split('/').map(Number);
      return new Date(m === 1 ? c.year + 1 : c.year, m - 1, d);
    }
    const s = Solar.fromYmd(c.year + 1, 2, 15).getLunar().getPrevJie().getSolar();
    return new Date(s.getYear(), s.getMonth() - 1, s.getDay());
  };
  const out = [];
  const end = at(k + 1);
  for (const d = at(k); d < end; d.setDate(d.getDate() + 1)) {
    out.push({ date: new Date(d), label: `${d.getMonth() + 1}/${d.getDate()}`, gz: Solar.fromYmd(d.getFullYear(), d.getMonth() + 1, d.getDate()).getLunar().getDayInGanZhi() });
  }
  return out;
}

const ZHI_WX: Record<string, WuXing> = { 子: '水', 亥: '水', 寅: '木', 卯: '木', 巳: '火', 午: '火', 申: '金', 酉: '金', 辰: '土', 戌: '土', 丑: '土', 未: '土' };

export interface WuXingRankRow { wx: WuXing; pct: number; count: number; top: boolean }

// 全盘五行按力量从大到小排（分值和 weights 一样，含藏干、月令加重）。
// count 是八个字面上的个数（天干＋地支本气）。最大的一个标 top，第二名和它差不到 5 个百分点也一起标。
export function wuXingRank(c: BaziChart): WuXingRankRow[] {
  const raw = Object.fromEntries(WU_XING_ORDER.map((w) => [w, 0])) as Record<WuXing, number>;
  const count = { ...raw };
  for (const p of c.pillars) {
    raw[ganWuXing(p.gan)] += 1;
    count[ganWuXing(p.gan)] += 1;
    count[ZHI_WX[p.zhi]] += 1;
    p.hidden.forEach((h, i) => (raw[ganWuXing(h.gan)] += i > 0 ? 0.5 : p.label === '月柱' ? 3 : 1.5));
  }
  const total = Object.values(raw).reduce((a, b) => a + b, 0);
  const rows = WU_XING_ORDER.map((wx) => ({ wx, score: raw[wx], pct: Math.round((raw[wx] / total) * 100), count: count[wx], top: false }))
    .sort((a, b) => b.score - a.score);
  rows[0].top = true;
  if (rows[0].pct - rows[1].pct < 5) rows[1].top = true;
  return rows.map(({ wx, pct, count: n, top }) => ({ wx, pct, count: n, top }));
}

// 五行和十神的占比。天干每个 1 分，地支本气 1.5 分（月令加倍），中气余气各 0.5 分，和身强弱用的是同一套分值。
export function weights(c: BaziChart): { wuXing: Record<WuXing, number>; shiShen: { name: string; wx: WuXing; pct: number }[] } {
  const day = c.pillars[2].gan;
  const wx = Object.fromEntries(WU_XING_ORDER.map((w) => [w, 0])) as Record<WuXing, number>;
  const ss = new Map<string, number>();
  for (const p of c.pillars) {
    wx[ganWuXing(p.gan)] += 1;
    if (p.label !== '日柱') ss.set(p.gan, (ss.get(p.gan) ?? 0) + 1);
    p.hidden.forEach((h, i) => {
      const n = i > 0 ? 0.5 : p.label === '月柱' ? 3 : 1.5;
      wx[ganWuXing(h.gan)] += n;
      ss.set(h.gan, (ss.get(h.gan) ?? 0) + n);
    });
  }
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  const total = sum(Object.values(wx));
  const ssTotal = sum([...ss.values()]);
  for (const w of WU_XING_ORDER) wx[w] = Math.round((wx[w] / total) * 100);
  // 按比劫、食伤、财、官杀、印的顺序列满十个，没有的是 0
  const order = Object.keys(SHORT);
  return {
    wuXing: wx,
    shiShen: [...GANS].map((g) => ({ name: shiShen(day, g), wx: ganWuXing(g), pct: Math.round(((ss.get(g) ?? 0) / ssTotal) * 100) })).sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name)),
  };
}
