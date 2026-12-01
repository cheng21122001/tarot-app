import * as OpenCC from 'opencc-js/t2cn';
import { assessVigor, chartToObject, detectPatterns, generateChartByDatetime } from 'qimen-dunjia';

// 奇门排盘：qimen-dunjia（拆补 / 符头置闰），输出是繁体，这里统一转简体、整理成九宫。

const conv = OpenCC.Converter({ from: 'tw', to: 'cn' });
// 「乾」宫不能转成「干」，转换前先换成占位符。
export function t2s(s: string): string {
  return conv(s.replace(/乾/g, '')).replace(//g, '乾');
}

export type Method = '拆補' | '符頭';
export const METHOD_LABELS: Record<Method, string> = { 拆補: '拆补法', 符頭: '置闰法' };

// 库里的宫位顺序：上行 巽离坤，中行 震中兑，下行 艮坎乾。
export const PALACES = ['巽', '离', '坤', '震', '中', '兑', '艮', '坎', '乾'];
const PALACE_NUM: Record<string, number> = { 坎: 1, 坤: 2, 震: 3, 巽: 4, 中: 5, 乾: 6, 兑: 7, 艮: 8, 离: 9 };
const BRANCH_PALACE: Record<string, string> = { 子: '坎', 丑: '艮', 寅: '艮', 卯: '震', 辰: '巽', 巳: '巽', 午: '离', 未: '坤', 申: '坤', 酉: '兑', 戌: '乾', 亥: '乾' };
const GAN = '甲乙丙丁戊己庚辛壬癸';
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const MA: Record<string, string> = { 申: '寅', 子: '寅', 辰: '寅', 寅: '申', 午: '申', 戌: '申', 巳: '亥', 酉: '亥', 丑: '亥', 亥: '巳', 卯: '巳', 未: '巳' };

export interface QPalace {
  name: string; // 巽、离…
  num: number; // 洛书数
  tian: string; // 天盘干
  di: string; // 地盘干
  door: string; // 八门（中宫为空）
  star: string; // 九星
  god: string; // 八神（中宫为空）
  doorState?: string; // 旺相休囚死（通行本读法）
  starState?: string;
}

export interface QPattern {
  kind: '格局' | '十干克应';
  name: string;
  luck: string; // 吉、凶、中性
  palace: string | null;
  detail: string;
  words: string; // 典籍断语（十干克应才有）
  quote: string; // 出处原文，太长截断
  source: string; // 书名、篇名
  reading?: string; // 异说读法
}

export interface QimenChart {
  pillars: [string, string, string, string];
  jieqi: string;
  yuan: string;
  yinYang: string;
  ju: number;
  method: string;
  xunShou: string;
  fuShou: string;
  zhiFu: string;
  zhiFuPalace: string;
  zhiShi: string;
  zhiShiPalace: string;
  qinPalace: string; // 天禽寄宫
  palaces: QPalace[];
  kong: { zhi: string[]; palaces: string[] }; // 时旬空亡
  ma: { zhi: string; palace: string }; // 时支驿马
  patterns: QPattern[];
  monthWx: string;
}

function xunKong(gz: string): string[] {
  const g = GAN.indexOf(gz[0]);
  const z = ZHI.indexOf(gz[1]);
  const start = (z - g + 12) % 12; // 旬首地支
  return [ZHI[(start + 10) % 12], ZHI[(start + 11) % 12]];
}

const pad = (n: number) => String(n).padStart(2, '0');
const clip = (s: string) => (s.length > 70 ? `${s.slice(0, 70)}……` : s);

export function buildQimen(at: Date, method: Method = '拆補'): QimenChart {
  const stamp = `${at.getFullYear()}${pad(at.getMonth() + 1)}${pad(at.getDate())}${pad(at.getHours())}`;
  const o = chartToObject(generateChartByDatetime(stamp, { 定局法: method })) as Record<string, any>;
  const vigor = assessVigor(o) as any;
  const stateOf = (list: any[] | undefined, palace: string) => {
    const x = list?.find((v) => t2s(v.宮) === palace);
    const st = x?.狀態 ?? x?.諸家?.[0]?.狀態; // 八门直接给状态；九星列诸家读法，取第一家（通行本）
    return st ? t2s(st) : undefined;
  };
  const dirs: string[] = (o.方位 as string[]).map(t2s);
  const palaces: QPalace[] = dirs.map((name, i) => ({
    name,
    num: PALACE_NUM[name],
    tian: t2s(o.天盤[i]),
    di: t2s(o.地盤[i]),
    door: t2s(o.天門[i] ?? ''),
    star: t2s(o.九星[i] ?? ''),
    god: t2s(o.八神[i] ?? ''),
    doorState: stateOf(vigor.八門, name),
    starState: stateOf(vigor.九星, name),
  }));
  const hour = o.時柱 as string;
  const kongZhi = xunKong(hour);
  const maZhi = MA[hour[1]];
  const patterns: QPattern[] = (detectPatterns(o) as any[]).map((p) => ({
    kind: p.類 === '格局' ? '格局' : '十干克应',
    name: t2s(p.格),
    luck: t2s(p.吉凶),
    palace: p.宮 ? t2s(p.宮) : null,
    detail: t2s(p.細節 ?? ''),
    words: t2s(p.斷語 ?? ''),
    quote: t2s(clip(p.出處?.[0]?.文 ?? '')),
    source: p.出處?.[0] ? t2s(`《${p.出處[0].書}》${p.出處[0].篇}`) : '',
    reading: p.讀法 ? t2s(p.讀法) : undefined,
  }));
  return {
    pillars: [o.年柱, o.月柱, o.日柱, hour].map(t2s) as [string, string, string, string],
    jieqi: t2s(o.節氣),
    yuan: t2s(o.三元),
    yinYang: t2s(o.陰陽),
    ju: o.局數,
    method: METHOD_LABELS[o.定局法 as Method] ?? t2s(o.定局法),
    xunShou: t2s(o.旬首),
    fuShou: t2s(o.符首),
    zhiFu: t2s(o.值符),
    zhiFuPalace: t2s(o.值符落宮),
    zhiShi: t2s(o.值使),
    zhiShiPalace: t2s(o.值使落宮),
    qinPalace: t2s(o.天禽落宮 ?? ''),
    palaces,
    kong: { zhi: kongZhi, palaces: [...new Set(kongZhi.map((z) => BRANCH_PALACE[z]))] },
    ma: { zhi: maZhi, palace: BRANCH_PALACE[maZhi] },
    patterns,
    monthWx: t2s(vigor.月令?.五行 ?? ''),
  };
}

// 甲不上盘，遁在旬首对应的六仪下；找某个干在天盘的哪一宫。
export function palaceOfStem(c: QimenChart, gan: string): QPalace | undefined {
  const g = gan === '甲' ? c.fuShou : gan;
  return c.palaces.find((p) => p.name !== '中' && p.tian === g) ?? c.palaces.find((p) => p.tian === g);
}
