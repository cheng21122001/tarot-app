import { Solar } from 'lunar-javascript';
import type { BirthInfo } from '../domain/types';

// 四柱反推：给年月日时四柱，找出 1900–2100 年里对得上的日子。和排盘用同一套规则：立春换年、交节换月、0 点换日。
const GANS = '甲乙丙丁戊己庚辛壬癸';
const ZHIS = '子丑寅卯辰巳午未申酉戌亥';
export const JIA_ZI = Array.from({ length: 60 }, (_, i) => GANS[i % 10] + ZHIS[i % 12]);

// 年干定月干（五虎遁），从寅月排到丑月
export const monthsOf = (yearGz: string) => Array.from({ length: 12 }, (_, i) => GANS[((GANS.indexOf(yearGz[0]) % 5) * 2 + 2 + i) % 10] + ZHIS[(i + 2) % 12]);
// 日干定时干（五鼠遁）。最后一个是晚子时：23 点后日柱没换，时干已按第二天起
export const hoursOf = (dayGz: string) => {
  const first = (GANS.indexOf(dayGz[0]) % 5) * 2;
  return Array.from({ length: 13 }, (_, i) => GANS[(first + i) % 10] + ZHIS[i % 12]);
};

export interface Found {
  date: string; // YYYY-MM-DD
  time: string | null;
  text: string;
  lunar: string;
}

const p2 = (n: number) => String(n).padStart(2, '0');

export function reverse(year: string, month: string, day: string, hour: string | null, from = 1900, to = 2100): Found[] {
  const k = monthsOf(year).indexOf(month);
  if (k < 0) return [];
  const out: Found[] = [];
  const slot = hour ? hoursOf(day).indexOf(hour) : -1;
  if (hour && slot < 0) return [];
  // 一个时辰两小时，交节可能落在中间，所以头、中、尾都试
  const tries: [number, number][] = slot < 0 ? [[12, 0], [0, 0], [23, 59]] : slot === 0 ? [[0, 30], [0, 0], [0, 59]] : slot === 12 ? [[23, 30], [23, 0], [23, 59]] : [[slot * 2, 0], [slot * 2 - 1, 0], [slot * 2, 59]];
  // 从前一年找起：腊月落在下一个公历年的 1 月
  for (let y = from - 1 + ((((JIA_ZI.indexOf(year) - (from - 5)) % 60) + 60) % 60); y <= to; y += 60) {
    // 寅月约从 2/4 起，每个月三十天上下；前后多看几天，由排盘结果来定
    const start = new Date(y, 1 + k, 1);
    for (let i = 0; i < 45; i++) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const [yy, mm, dd] = [d.getFullYear(), d.getMonth() + 1, d.getDate()];
      if (yy > to || yy < from || Solar.fromYmd(yy, mm, dd).getLunar().getDayInGanZhi() !== day) continue;
      for (const [h, mi] of tries) {
        const l = Solar.fromYmdHms(yy, mm, dd, h, mi, 0).getLunar();
        const ec = l.getEightChar();
        if (ec.getYear() !== year || ec.getMonth() !== month || ec.getDay() !== day || (hour && ec.getTime() !== hour)) continue;
        out.push({ date: `${yy}-${p2(mm)}-${p2(dd)}`, time: hour ? `${p2(h)}:${p2(mi)}` : null, text: `${yy}年${mm}月${dd}日`, lunar: `农历${l.getMonthInChinese()}月${l.getDayInChinese()}` });
        break;
      }
    }
  }
  return out;
}

export const birthOf = (f: Found): BirthInfo => ({ calendar: 'solar', date: f.date, leapMonth: false, time: f.time, gender: 'female' });
