import { describe, expect, it } from 'vitest';
import { shiShen, type BaziChart } from './chart';
import { riZhuStrength } from './strength';

// 用四柱直接拼一个盘（只填强弱判断要用的字段）。几张强弱分明的典型盘，用来防止计分再整体偏向一边。
const HIDDEN: Record<string, string> = { 子: '癸', 丑: '己癸辛', 寅: '甲丙戊', 卯: '乙', 辰: '戊乙癸', 巳: '丙庚戊', 午: '丁己', 未: '己丁乙', 申: '庚壬戊', 酉: '辛', 戌: '戊辛丁', 亥: '壬甲' };
function chart(gz: string): BaziChart {
  const ps = gz.split(' ');
  const day = ps[2][0];
  const labels = ['年柱', '月柱', '日柱', '时柱'] as const;
  return {
    pillars: ps.map((p, i) => ({ label: labels[i], gan: p[0], zhi: p[1], ganShiShen: i === 2 ? '日主' : shiShen(day, p[0]), hidden: [...HIDDEN[p[1]]].map((g) => ({ gan: g, shiShen: shiShen(day, g) })), naYin: '', diShi: '' })),
  } as unknown as BaziChart;
}
const strongish = ['身强', '偏强'];
const weakish = ['身弱', '偏弱'];

describe('身强弱（典型盘回归）', () => {
  it('例一 甲木两寅禄、两壬印透：偏强以上', () => expect(strongish).toContain(riZhuStrength(chart('戊寅 壬戌 甲寅 壬申')).level));
  it('例二 丁火两巳、丙乙透：偏强以上', () => expect(strongish).toContain(riZhuStrength(chart('丙辰 壬辰 丁巳 乙巳')).level));
  it('例三 辛金未月得令、酉根：偏强以上', () => expect(strongish).toContain(riZhuStrength(chart('乙酉 癸未 辛亥 乙未')).level));
  it('例四 癸水巳月、火土多：偏弱以下', () => expect(weakish).toContain(riZhuStrength(chart('戊寅 丁巳 癸酉 丁巳')).level));
  it('例五 戊土子月、三金泄：偏弱以下', () => expect(weakish).toContain(riZhuStrength(chart('辛巳 庚子 戊午 辛酉')).level));
  it('例六 丙火亥月、癸癸庚：偏弱以下', () => expect(weakish).toContain(riZhuStrength(chart('癸未 癸亥 丙申 庚寅')).level));
  it('例七 丙火未月（夏季火旺）、午为帝旺、甲乙印透：偏强以上', () => expect(strongish).toContain(riZhuStrength(chart('甲申 辛未 丙午 乙未')).level));
  it('身强时喜忌反过来：喜食伤财官，忌印比', () => {
    const s = riZhuStrength(chart('戊寅 壬戌 甲寅 壬申'));
    expect(s.ji.map((x) => x.role)).toEqual(['印', '比劫']);
  });
});
