import { describe, expect, it } from 'vitest';
import { buildVedicChart } from './chart';
import { vedicRelations } from './relations';

// 2000-08-16 04:30 成都：巨蟹上升，日火水在巨蟹，月亮水瓶，木土金牛，金星狮子
const c = buildVedicChart({ calendar: 'solar', date: '2000-08-16', leapMonth: false, time: '04:30', gender: 'female', place: { name: '成都', lat: 30.66, lon: 104.07, tz: 'Asia/Shanghai' } }, 2026)!;
const rel = vedicRelations(c);
const get = (t: string) => rel.find((r) => r.title === t);

describe('vedicRelations', () => {
  it('命主星月亮落8宫', () => {
    expect(get('命主星月亮落8宫')?.weight).toBe(9);
  });
  it('火星落陷有破、是 Yogakaraka', () => {
    expect(get('火星落陷有破')?.text).toContain('Neecha Bhanga');
    expect(get('火星是 Yogakaraka')?.text).toContain('第5、10宫');
  });
  it('落陷的宫主落角宫说好坏参半', () => {
    expect(get('10宫主火星落1宫')?.text).toContain('好坏参半');
  });
  it('Gaja-Kesari 成立、Kemadruma 被部分抵消', () => {
    expect(get('Gaja-Kesari 瑜伽')).toBeTruthy();
    expect(get('Kemadruma 瑜伽')?.text).toContain('部分抵消');
  });
  it('日水合相成 Budha-Aditya，水星燃烧', () => {
    expect(rel.find((r) => r.title.startsWith('太阳火星水星合相'))?.text).toContain('Budha-Aditya');
    expect(get('水星燃烧')).toBeTruthy();
  });
  it('土星照上升', () => {
    expect(get('土星的相位')?.text).toContain('照到上升');
  });
  it('时辰不详时以月亮为第1宫也能算', () => {
    const m = buildVedicChart({ calendar: 'solar', date: '2000-08-16', leapMonth: false, time: null, gender: 'female', place: { name: '成都', lat: 30.66, lon: 104.07, tz: 'Asia/Shanghai' } }, 2026);
    if (m) expect(vedicRelations(m).length).toBeGreaterThan(5);
  });
});

import { functionalRole } from './extra';
describe('吠陀进阶', () => {
  it('巨蟹上升：火星是 Yogakaraka，土星主7、8宫为凶，月亮命主星为吉', () => {
    expect(functionalRole(c, 'mars').role).toBe('大吉');
    expect(functionalRole(c, 'saturn').role).toBe('凶');
    expect(functionalRole(c, 'moon').role).toBe('吉');
  });
  it('盘中要点有功能吉星、月亮星宿、当年土星', () => {
    const t = rel.map((r) => r.title);
    expect(t.some((x) => x.startsWith('功能吉星'))).toBe(true);
    expect(t.some((x) => x.startsWith('月亮星宿'))).toBe(true);
    expect(t.some((x) => x.startsWith('2026 年土星'))).toBe(true);
  });
});
