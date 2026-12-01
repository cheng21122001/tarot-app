import { astro } from 'iztro';
import { MAJOR, PALACES } from '../hints/ziwei';
import type { ZiweiInput } from '../ziwei/input';
import { ziweiDecades, ziweiYear } from '../ziwei/months';

// 紫微的「简单说」，单独成文件，跟着紫微页一起懒加载。
const firstSentence = (s: string) => s.split('。').slice(1).join('。').replace(/。+$/, '');

export function ziweiPlain(i: ZiweiInput, year: number, date: Date): string {
  const a = i.birthdayType === 'solar'
    ? astro.bySolar(i.birthday, i.birthTime, i.gender, true, 'zh-CN')
    : astro.byLunar(i.birthday, i.birthTime, i.gender, i.isLeapMonth, true, 'zh-CN');
  const ming = a.palace('命宫')!;
  const majors = ming.majorStars.map((s) => s.name);
  const traits = majors.map((m) => firstSentence(MAJOR[m] ?? '')).filter(Boolean).join('；');
  const ji = a.palaces.find((p) => [...p.majorStars, ...p.minorStars].some((s) => s.mutagen === '忌'));
  const plainPalace = (name: string) => (PALACES[name] ?? '').replace(/^看/, '').split('，')[0].replace(/^也叫.+?宫，看/, '');
  const dec = ziweiDecades(i, year).find((d) => d.current);
  const y = ziweiYear(i, date);
  const parts = [
    majors.length ? `你的命宫是${majors.join('、')}：${traits}。` : '你的命宫没有主星，性格比较受环境影响，可塑性强。',
    ji ? `一辈子最在意、最放不下的地方在「${plainPalace(ji.name)}」这一块。` : '',
    dec ? `现在这十年（${dec.range[0]}–${dec.range[1]} 岁）的重心在「${plainPalace(dec.palace)}」${dec.tags.some((t) => t.startsWith('忌')) ? '，这段时间有让你卡住的事，要多用心' : dec.tags.some((t) => t.startsWith('禄')) ? '，这段时间有机会和收获' : ''}。` : '',
    `${y.year} 年的重心在「${plainPalace(y.palace)}」${y.tags.some((t) => t.startsWith('忌')) ? `，其中${y.tags.filter((t) => t.startsWith('忌')).join('、').replace(/忌入命/, '自己').replace(/忌入官/, '工作').replace(/忌入财/, '钱').replace(/忌入夫妻/, '感情').replace(/忌冲命/, '外部的事冲到自己')}方面容易有卡住的事` : ''}。`,
  ];
  return parts.filter(Boolean).join('');
}

