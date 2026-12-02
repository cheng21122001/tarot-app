import { describe, expect, it } from 'vitest';
import { ziweiRelations } from './relations';

// 2000-8-16 寅时 女，和 react-iztro 盘面一致
const rel = ziweiRelations({ birthday: '2000-8-16', birthdayType: 'solar', isLeapMonth: false, birthTime: 2, gender: '女' });
const get = (t: string) => rel.find((r) => r.title === t);

describe('ziweiRelations', () => {
  it('生年四化：庚年 太阳禄 武曲权 太阴科 天同忌', () => {
    expect(get('生年化禄：太阳在子女宫')).toBeTruthy();
    expect(get('生年化权：武曲在财帛宫')).toBeTruthy();
    expect(get('生年化科：太阴在仆役宫')).toBeTruthy();
    expect(get('生年化忌：天同在疾厄宫')?.keys).toContain('zw:palace:父母');
  });
  it('宫干飞化：命宫壬干 紫微自化权，官禄丙干 廉贞自化忌', () => {
    expect(get('命宫飞化（宫干壬）')?.text).toContain('化权紫微入本宫（自化）');
    expect(get('官禄宫飞化（宫干丙）')?.text).toContain('自化忌');
  });
  it('化忌入命不重复说', () => {
    const t = get('子女宫飞化（宫干己）')!.text;
    expect(t.match(/入命宫/g)).toHaveLength(2); // 一次在飞化列表里，一次在说明里
  });
  it('落陷、夹宫、格局', () => {
    const t = rel.find((r) => /^天同(落陷|不得地)/.test(r.title));
    expect(t?.text).toContain('天魁');
    expect(t?.text).not.toMatch(/化解|有解|无解|缺点/);
    expect(get('昌曲夹父母宫')).toBeTruthy();
    expect(get('府相朝垣')).toBeTruthy();
    expect(get('铃贪格（迁移宫）')).toBeTruthy();
  });
  it('农历输入也能算', () => {
    expect(ziweiRelations({ birthday: '2000-7-17', birthdayType: 'lunar', isLeapMonth: false, birthTime: 2, gender: '女' }).length).toBeGreaterThan(10);
  });
});
