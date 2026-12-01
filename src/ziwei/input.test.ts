import { astro } from 'iztro';
import { describe, expect, it } from 'vitest';
import type { BirthInfo } from '../domain/types';
import { toZiweiInput } from './input';

const b = (over: Partial<BirthInfo>): BirthInfo => ({ calendar: 'solar', date: '2000-08-16', leapMonth: false, time: '04:30', gender: 'female', ...over });

describe('toZiweiInput', () => {
  it('日期去前导零、性别转中文', () => {
    expect(toZiweiInput(b({}))).toEqual({ birthday: '2000-8-16', birthdayType: 'solar', isLeapMonth: false, birthTime: 2, gender: '女' });
  });
  it('时辰边界：00 早子、01 丑、22 亥、23 晚子', () => {
    expect(toZiweiInput(b({ time: '00:10' }))?.birthTime).toBe(0);
    expect(toZiweiInput(b({ time: '01:00' }))?.birthTime).toBe(1);
    expect(toZiweiInput(b({ time: '22:59' }))?.birthTime).toBe(11);
    expect(toZiweiInput(b({ time: '23:00' }))?.birthTime).toBe(12);
  });
  it('闰月只在农历时生效', () => {
    expect(toZiweiInput(b({ leapMonth: true }))?.isLeapMonth).toBe(false);
    expect(toZiweiInput(b({ calendar: 'lunar', leapMonth: true }))?.isLeapMonth).toBe(true);
  });
  it('时辰不详或日期没填完返回 null', () => {
    expect(toZiweiInput(b({ time: null }))).toBeNull();
    expect(toZiweiInput(b({ date: '2000--' }))).toBeNull();
  });
  it('iztro 能排出十二宫', () => {
    const i = toZiweiInput(b({}))!;
    expect(astro.bySolar(i.birthday, i.birthTime, i.gender, true, 'zh-CN').palaces).toHaveLength(12);
  });
});
