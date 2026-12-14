import { describe, expect, it } from 'vitest';
import { buildChart } from '../bazi/chart';
import { newClient, type BirthInfo, type Client } from '../domain/types';
import { dayHits, dayInfo, monthGrid } from './calendar';
import { birthOf, hoursOf, monthsOf, reverse } from './reverse';

const solar = (date: string, time: string | null): BirthInfo => ({ calendar: 'solar', date, leapMonth: false, time, gender: 'female' });
const four = (b: BirthInfo) => buildChart(b, 2026)!.pillars.map((p) => p.gan + p.zhi);

describe('万年历', () => {
  it('格子从周一排起，补满整周', () => {
    const g = monthGrid(2026, 2);
    expect(g.length % 7).toBe(0);
    expect([g[0].m, g[0].d]).toEqual([1, 26]);
    expect(g.filter((c) => c.inMonth)).toHaveLength(28);
    expect(g.find((c) => c.m === 2 && c.d === 4)!.note).toBe('立春');
    expect(g.find((c) => c.m === 2 && c.d === 17)!.note).toBe('春节');
  });
  it('立春当天换年换月，给出交节时刻', () => {
    expect(dayInfo(2026, 2, 3).pillars.slice(0, 2)).toEqual(['乙巳', '己丑']);
    const i = dayInfo(2026, 2, 4);
    expect(i.pillars.slice(0, 2)).toEqual(['丙午', '庚寅']);
    expect(i.jie.map((j) => j.name)).toEqual(['立春', '雨水']);
    expect(i.jie[0].at).toMatch(/^2\/4 04:0\d$/);
  });
  it('时辰干支和排盘一致', () => {
    const i = dayInfo(2000, 8, 16);
    expect(i.hours[2]).toBe(four(solar('2000-08-16', '04:30'))[3]);
    expect(i.pillars[2]).toBe(four(solar('2000-08-16', '04:30'))[2]);
  });
  it('和命主日柱的关系', () => {
    const c: Client = { ...newClient(), name: '甲', birth: solar('2000-08-16', null) }; // 丙午日
    const names = (gz: string, m = 1, d = 1) => dayHits(gz, m, d, [c]).map((h) => h.name);
    expect(names('丙午')).toEqual(['和日柱相同']);
    expect(names('壬子')).toEqual(['冲日支', '冲日干']);
    expect(names('辛未')).toEqual(['合日支', '合日干']);
    expect(names('戊寅', 8, 16)).toEqual(['公历生日']);
  });
});

describe('四柱反推', () => {
  it('排出来的盘都能反推回去', () => {
    for (const [d, t] of [['2000-08-16', '04:30'], ['1988-02-04', '22:30'], ['1960-01-20', '12:00'], ['1999-12-31', '00:20'], ['1976-03-05', '23:40'], ['1900-03-01', '06:00'], ['2001-01-03', '15:00'], ['2024-02-04', '16:10'], ['2024-02-04', '16:50']] as const) {
      const p = four(solar(d, t));
      const r = reverse(p[0], p[1], p[2], p[3]);
      expect(r.map((x) => x.date), `${d} ${t}`).toContain(d);
      for (const x of r) expect(four(birthOf(x))).toEqual(p);
    }
  });
  it('时辰不详也能找；月柱时柱按遁干列出', () => {
    const p = four(solar('2000-08-16', null));
    const r = reverse(p[0], p[1], p[2], null);
    expect(r.map((x) => x.date)).toContain('2000-08-16');
    expect(r[0].time).toBeNull();
    expect(monthsOf('甲子')[0]).toBe('丙寅');
    expect(hoursOf('甲子')[0]).toBe('甲子');
    expect(hoursOf('甲子')[12]).toBe('丙子');
    expect(reverse('甲子', '甲寅', '甲子', null)).toEqual([]);
  });
});
