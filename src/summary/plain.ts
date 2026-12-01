import type { BaziChart } from '../bazi/chart';
import { riZhuStrength, xiJiOf } from '../bazi/strength';
import { GAN } from '../hints/bazi';
import { SIGNS as SIGN_TEXT } from '../hints/vedic';
import { functionalRole } from '../vedic/extra';
import { PLANET_NAMES, saturnFromMoon, SIGNS, type VedicChart } from '../vedic/chart';

// 给没基础的人看的「简单说」：不用术语，只讲是什么样的人、需要什么、怕什么、这几年顺不顺。

const ROLE_PLAIN: Record<string, string> = {
  印: '学习、长辈和贵人的照顾',
  比劫: '朋友同伴的支持、自己的底气',
  食伤: '表达自己、发挥才华、做出作品',
  财: '赚钱、管理钱和资源',
  官杀: '规矩、责任、压力和地位',
};
const WX_NAME: Record<string, string> = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };

export function baziPlain(c: BaziChart): string {
  const day = c.pillars[2].gan;
  const st = riZhuStrength(c);
  const look = GAN[day].split('。')[1] ?? '';
  const xi = st.xi.map((x) => `${x.wx}（${ROLE_PLAIN[x.role]}）`).join('、');
  const ji = st.ji.map((x) => `${x.wx}（${ROLE_PLAIN[x.role]}）`).join('、');
  const strong = st.ratio >= 0.5;
  const parts = [
    `你是${day}${WX_NAME[day]}，${look.replace(/。?$/, '。')}`,
    `整体来说你自己的力量${strong ? '比较足，事情扛得住，关键是把力气用出去' : '不太够，容易累，需要外面的支持'}。`,
    `对你有帮助的是：${xi}；让你觉得累、阻碍多的是：${ji}。`,
    `最需要的是${st.yong.wx}，也就是${ROLE_PLAIN[st.yong.role]}。`,
  ];
  if (c.currentDaYun) {
    const v = xiJiOf(st, c.currentDaYun.ganZhi);
    parts.push(`现在这十年（${c.currentDaYun.startYear}–${c.currentDaYun.endYear}）${v === '喜' ? '整体比较顺' : v === '忌' ? '整体比较辛苦，要稳着走' : '不好不坏'}，`);
  }
  const ly = xiJiOf(st, c.liuNian.ganZhi);
  parts.push(`${c.year} 年${ly === '喜' ? '是顺的一年' : ly === '忌' ? '是要多用心的一年' : '平平稳稳'}。`);
  return parts.join('');
}

export function vedicPlain(c: VedicChart): string {
  const tail = (s: string) => SIGN_TEXT[s].replace(/^.+?。/, '');
  const parts: string[] = [];
  if (c.lagna) parts.push(`别人眼里的你（上升${SIGNS[c.lagna.sign]}）：${tail(SIGNS[c.lagna.sign])}`);
  parts.push(`你内心的样子（月亮${SIGNS[c.moon.sign]}）：${tail(SIGNS[c.moon.sign])}`);
  if (c.currentMd) {
    const r = functionalRole(c, c.currentMd.lord).role;
    parts.push(`现在走的是${PLANET_NAMES[c.currentMd.lord]}的大运，对你来说${r === '大吉' || r === '吉' ? '是帮忙的星，这些年比较顺' : r === '凶' ? '是添麻烦的星，这些年要多用心' : '不好不坏'}。`);
  }
  const sat = c.transits.saturn.find((t) => c.refDate >= t.from && c.refDate < t.to);
  if (sat && saturnFromMoon(sat.fromMoon)) parts.push(`${c.year} 年土星在给你压力（俗称「七年半」那类时段），责任重、节奏慢，稳着走就好。`);
  return parts.join('');
}
