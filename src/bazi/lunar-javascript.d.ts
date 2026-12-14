// lunar-javascript 不带类型声明，这里只声明用到的部分。
declare module 'lunar-javascript' {
  export class Solar {
    static fromYmd(y: number, m: number, d: number): Solar;
    static fromYmdHms(y: number, m: number, d: number, h: number, mi: number, s: number): Solar;
    getYear(): number;
    getMonth(): number;
    getDay(): number;
    getHour(): number;
    getMinute(): number;
    getLunar(): Lunar;
    getWeek(): number; // 0 周日
    getFestivals(): string[];
  }
  export class Lunar {
    static fromYmdHms(y: number, m: number, d: number, h: number, mi: number, s: number): Lunar;
    static fromYmd(y: number, m: number, d: number): Lunar;
    getSolar(): Solar;
    getEightChar(): EightChar;
    getYear(): number;
    getMonth(): number; // 闰月为负数
    getDay(): number;
    getYearInGanZhiExact(): string;
    getMonthInGanZhiExact(): string;
    getDayInGanZhi(): string;
    getYearInChinese(): string;
    getMonthInChinese(): string;
    getDayInChinese(): string;
    getPrevJie(): JieQi;
    getYearInGanZhiByLiChun(): string;
    getMonthInGanZhi(): string; // 交节当天整天算新的月
    getJieQi(): string; // 当天交的节气，没有是空字符串
    getJieQiTable(): Record<string, Solar>;
    getFestivals(): string[];
  }
  export class JieQi {
    getName(): string;
    getSolar(): Solar;
  }
  type P = 'Year' | 'Month' | 'Day' | 'Time';
  export type EightChar = {
    setSect(sect: 1 | 2): void; // 1：23 点起算第二天；2：0 点换日
    getDayGan(): string;
    getDayXunKong(): string;
    getMingGong(): string;
    getTaiYuan(): string;
    getYun(gender: 0 | 1): Yun;
  } & { [K in `get${P}`]: () => string } & { [K in `get${P}WuXing` | `get${P}NaYin` | `get${P}DiShi`]: () => string } & {
    [K in `get${P}HideGan`]: () => string[];
  };
  export class Yun {
    getStartYear(): number;
    getStartMonth(): number;
    getStartSolar(): Solar;
    getDaYun(n?: number): DaYun[];
  }
  export class DaYun {
    getGanZhi(): string;
    getStartYear(): number;
    getEndYear(): number;
    getStartAge(): number;
    getXiaoYun(n?: number): { getYear(): number; getGanZhi(): string }[];
  }
  export const LunarUtil: { NAYIN: Record<string, string> };
}
