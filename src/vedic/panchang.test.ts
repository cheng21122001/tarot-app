import { describe, expect, it } from 'vitest';
import { panchang } from './panchang';
import type { VedicChart } from './chart';

const fake = (sun: number, moon: number, birthText = '2000年1月1日 12:00') =>
  ({ planets: [{ id: 'sun', lon: sun }], moon: { lon: moon }, birthText }) as unknown as VedicChart;

describe('panchang', () => {
  it('新月刚过是白半月第1日、Kimstughna', () => {
    const [vara, tithi, , karana] = panchang(fake(100, 103));
    expect(tithi.value).toBe('白半月第1日 Pratipada');
    expect(karana.value).toBe('Kimstughna');
    expect(vara.value).toContain('星期六'); // 2000-01-01 是星期六
  });
  it('满月和黑半月', () => {
    expect(panchang(fake(0, 175))[1].value).toBe('白半月第15日 Purnima');
    expect(panchang(fake(0, 359))[1].value).toBe('黑半月第15日 Amavasya');
    expect(panchang(fake(0, 359))[3].value).toBe('Naga');
    expect(panchang(fake(0, 7))[3].value).toBe('Bava');
  });
  it('Yoga 按日月黄经和算', () => {
    expect(panchang(fake(0, 1))[2].value).toBe('Vishkambha（支柱）');
    expect(panchang(fake(180, 179))[2].value).toBe('Vaidhriti（分离）');
  });
});
