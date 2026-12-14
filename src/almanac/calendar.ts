import { Solar } from 'lunar-javascript';
import { birthSolar, buildChart } from '../bazi/chart';
import { CHONG, GAN_CHONG, GAN_HE, HAI, pair, ZHI_HE } from '../bazi/relations';
import type { Client } from '../domain/types';

// 万年历：一个月的格子，一天的详情，和这天的干支碰到哪些命主的日柱。
export interface DayCell {
  y: number;
  m: number;
  d: number;
  gz: string;
  note: string; // 节气、节日、农历初一写月名，其余写农历日
  strong: boolean; // 节气或节日
  inMonth: boolean;
}

const p2 = (n: number) => String(n).padStart(2, '0');
const FEST = ['春节', '元宵节', '端午节', '七夕节', '中秋节', '重阳节', '腊八节', '除夕', '元旦节', '清明节', '劳动节', '国庆节'];

function cell(dt: Date, month: number): DayCell {
  const [y, m, d] = [dt.getFullYear(), dt.getMonth() + 1, dt.getDate()];
  const solar = Solar.fromYmd(y, m, d);
  const l = solar.getLunar();
  const fest = [...l.getFestivals(), ...solar.getFestivals()].find((f) => FEST.includes(f))?.replace(/(?<=..)节$/, '');
  const jq = l.getJieQi();
  return { y, m, d, gz: l.getDayInGanZhi(), note: jq || fest || (l.getDay() === 1 ? `${l.getMonthInChinese()}月` : l.getDayInChinese()), strong: Boolean(jq || fest), inMonth: m === month };
}

// 周一开头，补齐前后月的几天，按需要排 4 到 6 行。
export function monthGrid(y: number, m: number): DayCell[] {
  const lead = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const days = new Date(y, m, 0).getDate();
  return Array.from({ length: Math.ceil((lead + days) / 7) * 7 }, (_, i) => cell(new Date(y, m - 1, 1 - lead + i), m));
}

export interface DayInfo {
  pillars: [string, string, string]; // 年按立春换，月按节换，交节当天整天算新月
  lunar: string;
  week: string;
  jie: { name: string; at: string }[]; // 这个公历月里的两个节气和交节时刻
  hours: string[]; // 十二时辰的干支，子时按 0 点算
}

export function dayInfo(y: number, m: number, d: number): DayInfo {
  const solar = Solar.fromYmd(y, m, d);
  const l = solar.getLunar();
  const day = l.getDayInGanZhi();
  const first = (GANS.indexOf(day[0]) % 5) * 2; // 五鼠遁：甲己日起甲子
  const seen = new Set<string>();
  const jie: DayInfo['jie'] = [];
  for (let k = 1; k <= new Date(y, m, 0).getDate(); k++) {
    const x = Solar.fromYmd(y, m, k).getLunar();
    const name = x.getJieQi();
    if (!name || seen.has(name)) continue;
    seen.add(name);
    const at = Object.values(x.getJieQiTable()).find((s) => s.getYear() === y && s.getMonth() === m && s.getDay() === k);
    jie.push({ name, at: `${m}/${k}${at ? ` ${p2(at.getHour())}:${p2(at.getMinute())}` : ''}` });
  }
  return {
    pillars: [l.getYearInGanZhiByLiChun(), l.getMonthInGanZhi(), day],
    lunar: `农历${l.getMonthInChinese()}月${l.getDayInChinese()}`,
    week: `周${'日一二三四五六'[solar.getWeek()]}`,
    jie,
    hours: Array.from({ length: 12 }, (_, i) => GANS[(first + i) % 10] + ZHIS[i]),
  };
}

const GANS = '甲乙丙丁戊己庚辛壬癸';
const ZHIS = '子丑寅卯辰巳午未申酉戌亥';

// 这一天的日柱和每位命主日柱的关系。只列关系名，不分好坏。
export interface DayHit {
  name: string;
  clients: Client[];
}
export function dayHits(gz: string, m: number, d: number, clients: Client[]): DayHit[] {
  const hits = new Map<string, Client[]>();
  const add = (k: string, c: Client) => hits.set(k, [...(hits.get(k) ?? []), c]);
  for (const c of clients) {
    const p = buildChart(c.birth, 2000)?.pillars[2];
    if (!p) continue;
    const s = birthSolar(c.birth);
    if (s && s.m === m && s.d === d) add('公历生日', c);
    if (p.gan + p.zhi === gz) {
      add('和日柱相同', c);
      continue;
    }
    if (pair(p.gan, gz[0], GAN_HE)) add('合日干', c);
    if (pair(p.gan, gz[0], GAN_CHONG)) add('冲日干', c);
    if (pair(p.zhi, gz[1], ZHI_HE)) add('合日支', c);
    if (pair(p.zhi, gz[1], CHONG)) add('冲日支', c);
    if (pair(p.zhi, gz[1], HAI)) add('害日支', c);
  }
  return ['公历生日', '和日柱相同', '冲日支', '合日支', '害日支', '合日干', '冲日干'].flatMap((name) => (hits.has(name) ? [{ name, clients: hits.get(name)! }] : []));
}
