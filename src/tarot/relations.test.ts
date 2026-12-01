import { describe, expect, it } from 'vitest';
import { DECK } from '../cards/deck';
import { MEANINGS } from './meanings';
import { elementOf, tarotRelations } from './relations';
import { SPREADS } from './spreads';

const three = SPREADS.find((s) => s.id === 'three')!;
const celtic = SPREADS.find((s) => s.id === 'celtic')!;
const d = (id: string, reversed = false) => ({ id, reversed });

describe('牌义', () => {
  it('78 张都有正逆位牌义', () => {
    expect(DECK.filter((c) => !MEANINGS[c.id]?.[0] || !MEANINGS[c.id]?.[1]).map((c) => c.id)).toEqual([]);
  });
  it('元素：权杖火、圣杯水、大牌按星象', () => {
    expect(elementOf('wands-03')).toBe('火');
    expect(elementOf('cups-10')).toBe('水');
    expect(elementOf('major-16')).toBe('火'); // 塔 = 火星
    expect(elementOf('major-02')).toBe('水'); // 女祭司 = 月亮
  });
});

describe('tarotRelations', () => {
  it('大牌过半、结尾是大牌', () => {
    const r = tarotRelations(three, [d('major-13'), d('cups-05'), d('major-16')]);
    expect(r.map((x) => x.title)).toContain('大阿卡纳 2/3');
    expect(r.map((x) => x.title)).toContain('结尾是大牌塔');
  });
  it('重复数字、全是小牌、缺元素', () => {
    const r = tarotRelations(three, [d('cups-05'), d('swords-05'), d('wands-05')]);
    const t = r.map((x) => x.title);
    expect(t).toContain('3 张数字 5');
    expect(t).toContain('大阿卡纳 0/3');
    expect(r.find((x) => x.title.startsWith('元素'))!.text).toContain('缺土');
  });
  it('相邻元素相克', () => {
    const r = tarotRelations(three, [d('wands-02'), d('cups-02'), null]);
    expect(r.find((x) => x.title === '过去→现在：火水')!.text).toContain('相克');
  });
  it('逆位多', () => {
    expect(tarotRelations(three, [d('cups-01', true), d('cups-02', true), d('cups-03', true)]).map((x) => x.title)).toContain('逆位 3/3');
  });
  it('凯尔特十字关键位置对照', () => {
    const draws = DECK.slice(0, 10).map((c) => d(c.id));
    expect(tarotRelations(celtic, draws).map((x) => x.title)).toEqual(expect.arrayContaining(['现状 vs 阻碍', '目标 vs 结果']));
  });
  it('没抽牌时为空', () => {
    expect(tarotRelations(three, [null, null, null])).toEqual([]);
  });
});
