import { describe, expect, it } from 'vitest';
import { currentMonthIndex, yearGanZhi } from './months';

const JIE = ['2/4', '3/5', '4/5', '5/5', '6/5', '7/7', '8/7', '9/7', '10/8', '11/7', '12/7', '1/5'];

describe('流月里今天是哪一格', () => {
  it('年中、年尾', () => {
    expect(currentMonthIndex(JIE, 2026, new Date(2026, 11, 15))).toBe(10);
    expect(currentMonthIndex(JIE, 2026, new Date(2026, 2, 4))).toBe(0);
  });
  it('公历一月还算上一年的最后一格', () => {
    expect(currentMonthIndex(JIE, 2026, new Date(2027, 0, 20))).toBe(11);
    expect(currentMonthIndex(JIE, 2027, new Date(2027, 0, 20))).toBe(-1);
  });
  it('别的年份不标', () => {
    expect(currentMonthIndex(JIE, 2025, new Date(2026, 5, 1))).toBe(-1);
    expect(currentMonthIndex(JIE, 2027, new Date(2026, 5, 1))).toBe(-1);
  });
});

it('年干支', () => {
  expect(yearGanZhi(2026)).toBe('丙午');
  expect(yearGanZhi(1984)).toBe('甲子');
  expect(yearGanZhi(1900)).toBe('庚子');
});
