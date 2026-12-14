import { birthSun } from '../bazi/chart';
import type { BirthInfo } from '../domain/types';

export interface ZiweiInput {
  birthday: string; // YYYY-M-D
  birthdayType: 'solar' | 'lunar';
  isLeapMonth: boolean;
  birthTime: number; // iztro 时辰索引：0 早子(00-01) … 11 亥，12 晚子(23-24)
  gender: '男' | '女';
}

const slot = (h: number) => (h === 23 ? 12 : Math.floor((h + 1) / 2));

// 命主的出生信息换成 iztro 的参数；日期没填完或时辰不详时排不了紫微，返回 null。
export function toZiweiInput(b: BirthInfo): ZiweiInput | null {
  const m = b.date.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m || !b.time) return null;
  const h = Number(b.time.split(':')[0]);
  if (!Number.isInteger(h) || h < 0 || h > 23) return null;
  const gender = b.gender === 'male' ? '男' : '女';
  const sun = b.trueSolar ? birthSun(b) : null;
  if (sun) return { birthday: `${sun.y}-${sun.m}-${sun.d}`, birthdayType: 'solar', isLeapMonth: false, birthTime: slot(sun.h), gender };
  return {
    birthday: `${m[1]}-${Number(m[2])}-${Number(m[3])}`,
    birthdayType: b.calendar,
    isLeapMonth: b.calendar === 'lunar' && b.leapMonth,
    birthTime: slot(h),
    gender,
  };
}
