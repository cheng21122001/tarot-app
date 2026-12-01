import { astro } from 'iztro';
import type { BaziChart } from '../bazi/chart';
import { geJu } from '../bazi/relations';
import { GAN } from '../hints/bazi';
import { SIGNS as SIGN_TEXT } from '../hints/vedic';
import { MAJOR, MUTAGEN } from '../hints/ziwei';
import { SIGNS, type VedicChart } from '../vedic/chart';
import type { ZiweiInput } from '../ziwei/input';

// 按盘面规则拼一份性格概括草稿，给她自己改。只讲倾向，不下断语。

const WX: Record<string, string> = {
  甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水',
  寅: '木', 卯: '木', 巳: '火', 午: '火', 辰: '土', 戌: '土', 丑: '土', 未: '土', 申: '金', 酉: '金', 亥: '水', 子: '水',
};
const SHENG_ME: Record<string, string> = { 木: '水', 火: '木', 土: '火', 金: '土', 水: '金' };

const GROUP: Record<string, string> = { 比肩: '比劫', 劫财: '比劫', 食神: '食伤', 伤官: '食伤', 偏财: '财', 正财: '财', 七杀: '官杀', 正官: '官杀', 偏印: '印', 正印: '印' };
const GROUP_TRAIT: Record<string, string> = {
  比劫: '主见强、独立，重义气和朋友，不太爱求人',
  食伤: '聪明、表达欲强，有才艺和想法，不喜欢被管着',
  财: '务实、重结果，对钱和资源敏感，人缘活络',
  官杀: '有责任感和规矩意识，自律，也容易给自己压力',
  印: '好学、心思细，重精神和安全感，有时想得多、做得少',
};
const GROUP_LACK: Record<string, string> = {
  比劫: '比劫少，单打独斗时底气不足，更需要身边有人支持',
  食伤: '食伤少，想法多藏在心里，不太主动表达',
  财: '财星少，对钱不太上心，理财要多留意',
  官杀: '官杀少，不喜欢被约束，规划和纪律要靠自己建立',
  印: '印星少，靠自己摸索多，长辈和贵人的庇护较少',
};

export function baziSummary(c: BaziChart): string {
  const dayGan = c.pillars[2].gan;
  const me = WX[dayGan];
  // 天干（除日主）和地支本气计十神，地支按本气算一次。
  const tags = [
    ...c.pillars.filter((p) => p.label !== '日柱').map((p) => p.ganShiShen),
    ...c.pillars.map((p) => p.hidden[0]?.shiShen).filter(Boolean),
  ];
  const count: Record<string, number> = { 比劫: 0, 食伤: 0, 财: 0, 官杀: 0, 印: 0 };
  tags.forEach((t) => GROUP[t] && count[GROUP[t]]++);
  // 粗算强弱：得令、帮扶（比劫和印）的字数，月令加倍。
  const month = c.pillars[1];
  const helps = (ch: string) => WX[ch] === me || WX[ch] === SHENG_ME[me];
  let score = 0;
  let total = 0;
  c.pillars.forEach((p) => {
    const w = p.label === '月柱' ? 2 : 1;
    if (p.label !== '日柱') {
      total += 1;
      if (helps(p.gan)) score += 1;
    }
    total += w;
    if (helps(p.zhi)) score += w;
  });
  const strong = score / total >= 0.5;
  const sorted = Object.entries(count).sort((a, b) => b[1] - a[1]);
  const top = sorted.filter(([, n]) => n >= 2 && n === sorted[0][1]).map(([g]) => g);
  const lack = sorted.filter(([, n]) => n === 0).map(([g]) => g);
  const ge = geJu(c);

  const lines = [
    `${dayGan}${me}日主，生于${month.zhi}月。${GAN[dayGan]}`,
    `日主${strong ? '偏强（得令或帮扶多），有主见、扛得住事，需要的是发挥和出口' : '偏弱（帮扶少），细腻敏感、容易受环境影响，需要的是支持和积累'}。这是按得令和帮扶粗算的，细判还要看格局。`,
  ];
  if (top.length) lines.push(`十神里${top.join('、')}最多：${top.map((g) => GROUP_TRAIT[g]).join('；')}。`);
  if (lack.length) lines.push(`${lack.map((g) => GROUP_LACK[g]).join('；')}。`);
  const lu = ['建禄格', '月劫格', '阳刃格'].includes(ge.main);
  if (lu) lines.push(`月令本气是比劫，论${ge.main}，用神另看天干透出的财官食伤。`);
  else if (ge.alt) lines.push(`取格有两说：按透干取${ge.main}，按本气论${ge.alt}，要看全局哪边更有力。`);
  else if (ge.sure) lines.push(`月令本气透出，取${ge.main}。`);
  else lines.push(`没有可取格的藏干透出，按月令本气论${ge.main}，格局力量打折。`);
  return lines.join('');
}

const PALACE_SHORT: Record<string, string> = {
  命宫: '自身', 兄弟: '兄弟朋友', 夫妻: '感情婚姻', 子女: '子女晚辈', 财帛: '钱财', 疾厄: '身体', 迁移: '外出和社交', 仆役: '朋友同事', 官禄: '事业', 田宅: '家宅', 福德: '精神和兴趣', 父母: '父母长辈',
};

export function ziweiSummary(i: ZiweiInput): string {
  const a = i.birthdayType === 'solar'
    ? astro.bySolar(i.birthday, i.birthTime, i.gender, true, 'zh-CN')
    : astro.byLunar(i.birthday, i.birthTime, i.gender, i.isLeapMonth, true, 'zh-CN');
  const ming = a.palace('命宫')!;
  const majors = ming.majorStars;
  const lines: string[] = [];
  if (majors.length) {
    lines.push(`命宫${majors.map((s) => `${s.name}${s.brightness ? `（${s.brightness}）` : ''}`).join('、')}。`);
    for (const s of majors) lines.push(`${s.name}：${(MAJOR[s.name] ?? '').split('。').slice(1).join('。') || MAJOR[s.name] || ''}`);
  } else {
    const opp = a.palaces[(a.palaces.indexOf(ming) + 6) % 12];
    lines.push(`命无正曜，借对宫${opp.majorStars.map((s) => s.name).join('、')}来看，性格可塑、受环境影响大。`);
  }
  const body = a.palaces.find((p) => p.isBodyPalace);
  if (body && body.name !== '命宫') lines.push(`身宫在${body.name}宫，后天的重心落在${PALACE_SHORT[body.name] ?? body.name}上。`);
  const ji = a.palaces.flatMap((p) => [...p.majorStars, ...p.minorStars].filter((s) => s.mutagen === '忌').map((s) => ({ s, p })))[0];
  if (ji) lines.push(`生年化忌在${ji.p.name}宫（${ji.s.name}），${MUTAGEN.忌.replace(/^化忌：四化之一，/, '')}`);
  return lines.join('');
}

export function vedicSummary(v: VedicChart): string {
  const lines: string[] = [];
  if (v.lagna) lines.push(`上升${SIGNS[v.lagna.sign]}：${SIGN_TEXT[SIGNS[v.lagna.sign]].replace(/^.+?。/, '')}`);
  lines.push(`月亮${SIGNS[v.moon.sign]}，内心${SIGN_TEXT[SIGNS[v.moon.sign]].replace(/^.+?。/, '')}`);
  return lines.join('');
}

export function draftSummary(parts: { bazi?: BaziChart | null; ziwei?: ZiweiInput | null; vedic?: VedicChart | null }): string {
  const out: string[] = [];
  if (parts.bazi) out.push(`【八字】${baziSummary(parts.bazi)}`);
  if (parts.ziwei) {
    try {
      out.push(`【紫微】${ziweiSummary(parts.ziwei)}`);
    } catch {
      // 农历日期不合法时 iztro 会抛错，草稿里跳过紫微
    }
  }
  if (parts.vedic) out.push(`【吠陀】${vedicSummary(parts.vedic)}`);
  return out.join('\n\n');
}
