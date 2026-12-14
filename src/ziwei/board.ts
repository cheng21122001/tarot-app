import { chartOf, ziweiDecades, ziweiYear } from './months';
import type { ZiweiInput } from './input';

// 自排的紫微盘要用的数据：十二宫、中宫信息，加这一年的大限和流年落宫。
export interface ZStar {
  name: string;
  bright: string;
  mutagen: string;
}
export interface ZPalace {
  index: number;
  name: string;
  stem: string;
  branch: string;
  isBody: boolean;
  majors: ZStar[];
  minors: ZStar[];
  adjs: ZStar[];
  range: [number, number];
  ages: number[];
  changSheng: string;
  row: number;
  col: number;
}
export interface ZBoard {
  palaces: ZPalace[];
  fiveElements: string;
  soul: string;
  body: string;
  decade: string | null; // 当前大限所在的本命宫名
  yearly: string; // 流年命宫所在的本命宫名
}

// 地支在 4×4 方盘上的位置：巳在左上角，顺时针绕一圈。
const CELL: Record<string, [number, number]> = {
  巳: [1, 1], 午: [1, 2], 未: [1, 3], 申: [1, 4], 酉: [2, 4], 戌: [3, 4], 亥: [4, 4], 子: [4, 3], 丑: [4, 2], 寅: [4, 1], 卯: [3, 1], 辰: [2, 1],
};

export function ziweiBoard(i: ZiweiInput, date: Date): ZBoard {
  const a = chartOf(i);
  const star = (s: { name: string; brightness?: string; mutagen?: string }): ZStar => ({ name: s.name, bright: s.brightness ?? '', mutagen: s.mutagen ?? '' });
  return {
    palaces: a.palaces.map((p, index) => ({
      index,
      name: p.name,
      stem: p.heavenlyStem,
      branch: p.earthlyBranch,
      isBody: p.isBodyPalace,
      majors: p.majorStars.map(star),
      minors: p.minorStars.map(star),
      adjs: p.adjectiveStars.map(star),
      range: p.decadal.range as [number, number],
      ages: p.ages,
      changSheng: p.changsheng12,
      row: CELL[p.earthlyBranch][0],
      col: CELL[p.earthlyBranch][1],
    })),
    fiveElements: a.fiveElementsClass,
    soul: a.soul,
    body: a.body,
    decade: ziweiDecades(i, date.getFullYear()).find((d) => d.current)?.palace ?? null,
    yearly: ziweiYear(i, date).palace,
  };
}

// 三方四正：本宫、两个三合宫、对宫。
export const sanFangOf = (k: number) => [(k + 4) % 12, (k + 8) % 12, (k + 6) % 12];
