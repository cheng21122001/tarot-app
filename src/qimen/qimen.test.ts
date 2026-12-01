import { describe, expect, it } from 'vitest';
import { buildQimen, palaceOfStem, t2s } from './chart';
import { QUESTIONS } from './meanings';
import { DOORS, GODS, STARS, STEMS } from './meanings';
import { qimenRelations } from './relations';

// 2026-12-01 15:30：丙午 己亥 己酉 壬申，小雪中元阴遁八局（拆补）
const c = buildQimen(new Date(2026, 11, 1, 15, 30));

describe('buildQimen', () => {
  it('四柱、节气、局数', () => {
    expect(c.pillars).toEqual(['丙午', '己亥', '己酉', '壬申']);
    expect([c.jieqi, c.yuan, c.yinYang, c.ju]).toEqual(['小雪', '中元', '阴', 8]);
  });
  it('乾宫不被转成干', () => {
    expect(c.palaces.map((p) => p.name)).toEqual(['巽', '离', '坤', '震', '中', '兑', '艮', '坎', '乾']);
    expect(t2s('天盤乾宮')).toBe('天盘乾宫');
  });
  it('旬空和马星：壬申时 甲子旬 空戌亥落乾，申马在寅落艮', () => {
    expect(c.kong).toEqual({ zhi: ['戌', '亥'], palaces: ['乾'] });
    expect(c.ma).toEqual({ zhi: '寅', palace: '艮' });
  });
  it('甲遁于符首', () => {
    expect(palaceOfStem(c, '甲')?.tian).toBe(c.fuShou);
  });
  it('盘上出现的门星神干都有解释', () => {
    for (const p of c.palaces) {
      if (p.door) expect(DOORS[p.door], p.door).toBeTruthy();
      expect(STARS[p.star], p.star).toBeTruthy();
      if (p.god) expect(GODS[p.god], p.god).toBeTruthy();
      expect(STEMS[p.tian], p.tian).toBeTruthy();
    }
  });
  it('置闰法也能排', () => {
    expect(buildQimen(new Date(2026, 11, 1, 15, 30), '符頭').method).toBe('置闰法');
  });
});

describe('qimenRelations', () => {
  it('每种问事都能找到用神，用神排最前', () => {
    for (const q of Object.keys(QUESTIONS) as (keyof typeof QUESTIONS)[]) {
      const r = qimenRelations(c, q);
      const first = r.find((x) => x.title !== '先说一句')!;
      expect(first.title.startsWith('用神'), q).toBe(true);
    }
  });
  it('日干时干生克', () => {
    expect(qimenRelations(c, 'money').find((r) => r.title.startsWith('日干落'))!.text).toContain('事来克我');
  });
  it('门迫只给白话不重复长注', () => {
    const r = qimenRelations(c, 'money').find((x) => x.title.startsWith('门迫'))!;
    expect(r.text).toContain('吉门被迫');
    expect(r.text).not.toContain('宫迫者');
  });
});

describe('奇门用神细节', () => {
  it('感情按对方性别取庚或乙，同性取六合加时干', () => {
    expect(qimenRelations(c, 'love', 'male').some((r) => /用神 .*庚/.test(r.title))).toBe(true);
    expect(qimenRelations(c, 'love', 'female').some((r) => /用神 .*乙/.test(r.title))).toBe(true);
    expect(qimenRelations(c, 'love', 'same').some((r) => /用神 .*(时干|六合)/.test(r.title))).toBe(true);
  });
  it('问病第一条是就医提醒，官司含天心', () => {
    expect(qimenRelations(c, 'health')[0].title).toBe('先说一句');
    expect(qimenRelations(c, 'lawsuit').some((r) => r.title.includes('天心'))).toBe(true);
  });
});
