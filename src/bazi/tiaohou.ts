import type { BaziChart } from './chart';

// 《穷通宝典》调候用神：十天干生于十二个月，各取哪几个天干调候（按先后）。用的是通行的简表。
// 月份按地支：寅 卯 辰 巳 午 未 申 酉 戌 亥 子 丑。
const MONTHS = '寅卯辰巳午未申酉戌亥子丑';
const TABLE: Record<string, string[]> = {
  甲: ['丙癸', '庚丙丁戊己', '庚丁壬', '癸庚丁', '癸庚丁', '癸庚丁', '庚丁壬', '庚丁丙', '庚甲丁壬癸', '庚丁丙戊', '丁庚丙', '丁庚丙'],
  乙: ['丙癸', '丙癸', '癸丙戊', '癸', '癸丙', '癸丙', '丙癸己', '癸丙丁', '癸辛', '丙戊', '丙', '丙'],
  丙: ['壬庚', '壬己', '壬甲', '壬庚癸', '壬庚', '壬庚', '壬戊', '壬癸', '甲壬', '甲戊庚壬', '壬戊己', '壬甲'],
  丁: ['甲庚', '庚甲', '甲庚', '甲庚', '壬庚癸', '甲壬庚', '甲庚丙戊', '甲庚丙戊', '甲庚戊', '甲庚', '甲庚', '甲庚'],
  戊: ['丙甲癸', '丙甲癸', '甲丙癸', '甲丙癸', '壬甲丙', '癸丙甲', '丙癸甲', '丙癸', '甲丙癸', '甲丙', '丙甲', '丙甲'],
  己: ['丙庚甲', '甲癸丙', '丙癸甲', '癸丙', '癸丙', '癸丙', '丙癸', '丙癸', '甲丙癸', '丙甲戊', '丙甲戊', '丙甲戊'],
  庚: ['戊甲壬丙丁', '丁甲庚丙', '甲丁壬癸', '壬戊丙丁', '壬癸', '丁甲', '丁甲', '丁甲丙', '甲壬', '丁丙', '丁甲丙', '丙丁甲'],
  辛: ['己壬庚', '壬甲', '壬甲', '壬甲癸', '壬己癸', '壬庚甲', '壬甲戊', '壬甲', '壬甲', '壬丙', '丙戊壬甲', '丙壬戊己'],
  壬: ['庚丙戊', '戊辛庚', '甲庚', '壬辛庚癸', '癸庚辛', '辛甲', '戊丁', '甲庚', '甲丙', '戊丙庚', '戊丙', '丙丁甲'],
  癸: ['辛丙', '庚辛', '丙辛甲', '辛', '庚辛壬癸', '庚辛壬癸', '丁', '辛丙', '辛甲壬癸', '庚辛戊丁', '丙辛', '丙丁'],
};

export interface TiaoHou {
  gans: string[]; // 调候用神，按先后
  found: { gan: string; where: string; tou: boolean }[]; // 盘里有的
  text: string;
}

export function tiaoHou(c: BaziChart): TiaoHou {
  const day = c.pillars[2].gan;
  const month = c.pillars[1].zhi;
  const gans = [...TABLE[day][MONTHS.indexOf(month)]].slice(0, 3);
  const found: TiaoHou['found'] = [];
  for (const g of gans) {
    const tou = c.pillars.filter((p) => p.label !== '日柱' && p.gan === g).map((p) => `${p.label.replace('柱', '干')}`);
    const cang = c.pillars.filter((p) => p.hidden.some((h) => h.gan === g)).map((p) => `${p.label.replace('柱', '支')}${p.zhi}`);
    if (tou.length) found.push({ gan: g, where: `透于${tou.join('、')}${cang.length ? `，根在${cang.join('、')}` : ''}`, tou: true });
    else if (cang.length) found.push({ gan: g, where: `藏于${cang.join('、')}`, tou: false });
  }
  const first = gans[0];
  const firstFound = found.find((f) => f.gan === first);
  const verdict = firstFound?.tou ? '调候首选透出，气候得宜' : firstFound ? '调候首选只藏不透，力量有限，等岁运透出' : found.length ? '调候首选不见，只有次选，力量打折' : '调候用神都不见，命局寒暖燥湿失衡，要靠岁运补';
  const text = `按《穷通宝典》，${day}生${month}月调候取${gans.join('、')}（先${first}${gans[1] ? `后${gans.slice(1).join('')}` : ''}）。${gans.map((g) => { const f = found.find((x) => x.gan === g); return `${g}${f ? f.where : '不见'}`; }).join('；')}。${verdict}。`;
  return { gans, found, text };
}
