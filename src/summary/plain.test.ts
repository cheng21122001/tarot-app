import { describe, expect, it } from 'vitest';
import { buildChart } from '../bazi/chart';
import { findTerms } from '../hints/glossary';
import { buildVedicChart } from '../vedic/chart';
import { toZiweiInput } from '../ziwei/input';
import { baziPlain, vedicPlain } from './plain';
import { ziweiPlain } from './plainZiwei';

const b = { calendar: 'solar' as const, date: '2004-07-26', leapMonth: false, time: '13:30', gender: 'female' as const, place: { name: '成都', lat: 30.66, lon: 104.07, tz: 'Asia/Shanghai' } };

describe('简单说', () => {
  it('八字：不出现术语，标点正常', () => {
    const t = baziPlain(buildChart(b, 2026)!);
    expect(t).toContain('你是丙火，像太阳');
    expect(t).not.toMatch(/得令|通根|十神|格局|用神/);
    expect(t).not.toContain('。。');
  });
  it('紫微、吠陀能生成，标点正常', () => {
    const z = ziweiPlain(toZiweiInput(b)!, 2026, new Date(2026, 11, 2));
    const v = vedicPlain(buildVedicChart(b, 2026)!);
    expect(z).toContain('命宫是');
    expect(z).not.toContain('。。');
    expect(v).toContain('别人眼里的你');
  });
});

describe('看不懂的词', () => {
  it('长词优先，不重复拆短词，单字不列', () => {
    const t = findTerms(['日主身弱，用神取木，调候取壬，化忌入官禄宫，三方四正']).map((x) => x.term);
    expect(t).toEqual(expect.arrayContaining(['日主', '身弱', '用神', '调候', '化忌', '三方四正']));
    expect(t).not.toContain('忌');
  });
});
