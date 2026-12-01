import { describe, expect, it } from 'vitest';
import { buildChart } from './chart';
import { shenSha } from './shensha';

// 2000-08-16 04:30 女：庚辰 甲申 丙午 庚寅
const c = buildChart({ calendar: 'solar', date: '2000-08-16', leapMonth: false, time: '04:30', gender: 'female' }, 2026)!;
const ss = shenSha(c);
const at = (n: string) => ss.find((x) => x.name === n)?.where ?? [];

describe('神煞', () => {
  it('羊刃：丙见午', () => expect(at('羊刃')).toEqual(['日支午']));
  it('驿马：辰年（申子辰）见寅，午日（寅午戌）见申', () => expect(at('驿马').sort()).toEqual(['时支寅', '月支申'].sort()));
  it('天乙贵人：庚年见丑未寅午，丙日见亥酉', () => expect(at('天乙贵人').sort()).toEqual(['日支午', '时支寅'].sort()));
  it('文昌：丙日见申', () => expect(at('文昌')).toContain('月支申'));
  it('元辰：阳年女取冲后一位（辰冲戌，后一位酉）不中', () => expect(at('元辰')).toEqual([]));
  it('每个命中的都有解释', () => ss.forEach((x) => expect(x.text).toBeTruthy()));
});
