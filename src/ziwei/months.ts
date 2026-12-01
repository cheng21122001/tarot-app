import { astro } from 'iztro';
import { Lunar } from 'lunar-javascript';
import type { Relation } from '../bazi/relations';
import { PALACES } from '../hints/ziwei';
import type { ZiweiInput } from './input';

// 紫微流月：按农历月，每月取十五日起运限，看流月命宫落本命哪一宫、流月四化飞到哪里。

export interface ZMonth {
  label: string; // 正月、二月……
  start: string; // 公历 M/D（初一）
  stem: string;
  branch: string;
  palace: string; // 流月命宫所在的本命宫名
  mutagens: { m: string; star: string; palace: string }[];
  tags: string[];
  relations: Relation[];
}

const MONTH_NAMES = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月'];
const MUT = ['禄', '权', '科', '忌'];
const KEY = ['命宫', '夫妻', '财帛', '官禄'];
const SHORT: Record<string, string> = { 命宫: '命', 夫妻: '夫妻', 财帛: '财', 官禄: '官', 疾厄: '疾', 迁移: '迁', 田宅: '田', 子女: '子', 兄弟: '兄', 父母: '父', 福德: '福', 仆役: '友' };
const MONTH_MUT: Record<string, string> = {
  禄: '这个月这一块有机会、有收获',
  权: '这个月在这一块更能掌控、做主',
  科: '这个月这一块有贵人、容易得到好评',
  忌: '这个月这一块容易卡住、放不下，宜多留心',
};
const pn = (n: string) => (n.endsWith('宫') ? n : `${n}宫`);

export function ziweiMonths(i: ZiweiInput, year: number): ZMonth[] {
  const a = i.birthdayType === 'solar'
    ? astro.bySolar(i.birthday, i.birthTime, i.gender, true, 'zh-CN')
    : astro.byLunar(i.birthday, i.birthTime, i.gender, i.isLeapMonth, true, 'zh-CN');
  const P = a.palaces;
  const where = (star: string) => P.find((p) => [...p.majorStars, ...p.minorStars].some((s) => s.name === star));
  const natalJi = P.find((p) => [...p.majorStars, ...p.minorStars].some((s) => s.mutagen === '忌'));

  return MONTH_NAMES.map((label, k) => {
    const first = Lunar.fromYmd(year, k + 1, 1).getSolar();
    const mid = Lunar.fromYmd(year, k + 1, 15).getSolar();
    const h = a.horoscope(new Date(mid.getYear(), mid.getMonth() - 1, mid.getDay()));
    const palace = P[h.monthly.index].name;
    const mutagens = (h.monthly.mutagen as string[]).map((star, j) => ({ m: MUT[j], star, palace: where(star)?.name ?? '' }));
    const tags: string[] = [];
    const rel: Relation[] = [];
    const key = `zw:month:${k}`;

    rel.push({ title: `流月命宫在本命${pn(palace)}`, text: `${label}流月命宫走到本命${pn(palace)}：${PALACES[palace] ?? ''}这个月的重心落在这一块。`, weight: 8, keys: [key] });
    if (palace === '命宫') tags.push('走命宫');
    if (natalJi && palace === natalJi.name) {
      tags.push('逢本命忌');
      rel.push({ title: '流月命宫逢本命化忌', text: `本命化忌在${pn(natalJi.name)}，这个月流月命宫正好走到这里，一生最在意的那件事这个月容易被触动。`, weight: 9, keys: [key] });
    }
    for (const x of mutagens) {
      if (!x.palace) continue;
      const opp = P[(P.findIndex((p) => p.name === x.palace) + 6) % 12].name;
      const important = KEY.includes(x.palace) || (x.m === '忌' && opp === '命宫');
      if (x.m === '忌' || x.m === '禄') {
        if (KEY.includes(x.palace)) tags.push(`${x.m}入${SHORT[x.palace]}`);
        else if (x.m === '忌' && opp === '命宫') tags.push('忌冲命');
      }
      rel.push({
        title: `流月化${x.m}（${x.star}）入${pn(x.palace)}`,
        text: `${label}宫干${h.monthly.heavenlyStem}，${x.star}化${x.m}，落本命${pn(x.palace)}${x.m === '忌' ? `、冲${pn(opp)}` : ''}：${MONTH_MUT[x.m]}。`,
        weight: important ? (x.m === '忌' || x.m === '禄' ? 8 : 6) : 3,
        keys: [key],
      });
    }
    return {
      label,
      start: `${first.getMonth()}/${first.getDay()}`,
      stem: h.monthly.heavenlyStem,
      branch: h.monthly.earthlyBranch,
      palace,
      mutagens,
      tags: [...new Set(tags)].slice(0, 2),
      relations: rel.sort((x, y) => y.weight - x.weight),
    };
  });
}

// 大限和流年：同样看运限命宫落本命哪一宫、运限四化飞到哪里。
type Astro = ReturnType<typeof astro.bySolar>;
function chartOf(i: ZiweiInput): Astro {
  return i.birthdayType === 'solar'
    ? astro.bySolar(i.birthday, i.birthTime, i.gender, true, 'zh-CN')
    : astro.byLunar(i.birthday, i.birthTime, i.gender, i.isLeapMonth, true, 'zh-CN');
}

const SCOPE_MUT: Record<string, string> = {
  禄: '这段时间这一块有机会、有收获',
  权: '这段时间在这一块更能掌控、做主',
  科: '这段时间这一块有贵人、名声',
  忌: '这段时间这一块容易卡住、放不下，是要用心的地方',
};

function scope(a: Astro, index: number, stars: string[], name: string, key: string) {
  const P = a.palaces;
  const where = (star: string) => P.find((p) => [...p.majorStars, ...p.minorStars].some((s) => s.name === star));
  const natalJi = P.find((p) => [...p.majorStars, ...p.minorStars].some((s) => s.mutagen === '忌'));
  const palace = P[index].name;
  const mutagens = stars.map((star, j) => ({ m: MUT[j], star, palace: where(star)?.name ?? '' }));
  const tags: string[] = [];
  const rel: Relation[] = [{ title: `${name}命宫在本命${pn(palace)}`, text: `${name}命宫走到本命${pn(palace)}：${PALACES[palace] ?? ''}这段时间的重心落在这一块。`, weight: 8, keys: [key] }];
  if (palace === '命宫') tags.push('走命宫');
  if (natalJi && palace === natalJi.name) {
    tags.push('逢本命忌');
    rel.push({ title: `${name}命宫逢本命化忌`, text: `本命化忌在${pn(natalJi.name)}，${name}命宫正好走到这里，一生最在意的那件事在这段时间被触动。`, weight: 9, keys: [key] });
  }
  for (const x of mutagens) {
    if (!x.palace) continue;
    const opp = P[(P.findIndex((p) => p.name === x.palace) + 6) % 12].name;
    if (x.m === '忌' || x.m === '禄') {
      if (KEY.includes(x.palace)) tags.push(`${x.m}入${SHORT[x.palace]}`);
      else if (x.m === '忌' && opp === '命宫') tags.push('忌冲命');
    }
    const important = KEY.includes(x.palace) || (x.m === '忌' && opp === '命宫');
    rel.push({ title: `${name}化${x.m}（${x.star}）入${pn(x.palace)}`, text: `${x.star}化${x.m}，落本命${pn(x.palace)}${x.m === '忌' ? `、冲${pn(opp)}` : ''}：${SCOPE_MUT[x.m]}。`, weight: important ? (x.m === '忌' || x.m === '禄' ? 8 : 6) : 3, keys: [key] });
  }
  return { palace, mutagens, tags: [...new Set(tags)].slice(0, 2), relations: rel.sort((p, q) => q.weight - p.weight) };
}

export interface ZDecade {
  range: [number, number];
  stem: string;
  branch: string;
  current: boolean;
  palace: string;
  mutagens: { m: string; star: string; palace: string }[];
  tags: string[];
  relations: Relation[];
}

const STEM_MUT: Record<string, string[]> = {
  甲: ['廉贞', '破军', '武曲', '太阳'], 乙: ['天机', '天梁', '紫微', '太阴'], 丙: ['天同', '天机', '文昌', '廉贞'], 丁: ['太阴', '天同', '天机', '巨门'],
  戊: ['贪狼', '太阴', '右弼', '天机'], 己: ['武曲', '贪狼', '天梁', '文曲'], 庚: ['太阳', '武曲', '太阴', '天同'], 辛: ['巨门', '太阳', '文曲', '文昌'],
  壬: ['天梁', '紫微', '左辅', '武曲'], 癸: ['破军', '巨门', '太阴', '贪狼'],
};

export function ziweiDecades(i: ZiweiInput, year: number): ZDecade[] {
  const a = chartOf(i);
  const birthYear = Number(i.birthday.split('-')[0]);
  const age = year - birthYear + 1; // 虚岁
  return a.palaces
    .map((p, idx) => {
      const d = p.decadal;
      const s = scope(a, idx, STEM_MUT[d.heavenlyStem] ?? [], '大限', `zw:decade:${idx}`);
      return { range: d.range as [number, number], stem: d.heavenlyStem, branch: d.earthlyBranch, current: age >= d.range[0] && age <= d.range[1], ...s };
    })
    .sort((x, y) => x.range[0] - y.range[0]);
}

export function ziweiYear(i: ZiweiInput, date: Date) {
  const a = chartOf(i);
  const h = a.horoscope(date);
  return { year: date.getFullYear(), stem: h.yearly.heavenlyStem, branch: h.yearly.earthlyBranch, ...scope(a, h.yearly.index, h.yearly.mutagen as string[], '流年', 'zw:year') };
}
