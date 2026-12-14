import { shiShen, type BaziChart } from '../bazi/chart';
import { HIDDEN } from '../bazi/columns';
import { geJu, WX } from '../bazi/relations';
import { shenSha } from '../bazi/shensha';
import { riZhuStrength } from '../bazi/strength';
import { WU_XING } from '../hints/bazi';
import { yearGanZhi } from '../lib/months';
import type { Topic, TopicView } from './topics';

const STAR: Record<string, string[]> = { 财星: ['正财', '偏财'], 官杀: ['正官', '七杀'], 食伤: ['食神', '伤官'], 印星: ['正印', '偏印'], 比劫: ['比肩', '劫财'] };
type Star = keyof typeof STAR;

// 每件事看哪些十神（和为什么看它）、哪几柱、哪些神煞。
interface Plan {
  stars: [Star, string][];
  pillars: [string, 'gan' | 'zhi' | 'both', string][];
  sha: string[];
}

function planOf(t: Topic, male: boolean): Plan {
  switch (t) {
    case '感情': return { stars: [male ? ['财星', '男命看妻子和异性缘'] : ['官杀', '女命看丈夫和异性缘']], pillars: [['日柱', 'zhi', '配偶宫']], sha: ['桃花', '红艳', '天乙贵人', '金舆', '孤辰', '寡宿'] };
    case '事业': return { stars: [['官杀', '看职位、规矩和上司'], ['食伤', '看本事和表达'], ['印星', '看资历和单位']], pillars: [['月柱', 'both', '工作环境和平台']], sha: ['将星', '国印', '驿马', '禄神', '天乙贵人'] };
    case '钱财': return { stars: [['财星', '看钱和资源'], ['食伤', '食伤生财，看靠什么挣'], ['比劫', '比劫克财，看谁来分']], pillars: [], sha: ['禄神', '劫煞', '元辰', '十恶大败'] };
    case '学业': return { stars: [['印星', '看学历、老师和吸收'], ['食伤', '看思路和发挥']], pillars: [], sha: ['文昌', '学堂', '词馆', '太极', '华盖'] };
    case '家人': return { stars: [['印星', '正印看母亲'], ['财星', '偏财看父亲'], ['比劫', '看兄弟姐妹']], pillars: [['年柱', 'both', '祖上和家族'], ['月柱', 'both', '父母和兄弟']], sha: [] };
    case '子女': return { stars: [male ? ['官杀', '男命看子女'] : ['食伤', '女命看子女']], pillars: [['时柱', 'both', '子女宫']], sha: [] };
    case '身体': return { stars: [], pillars: [['日柱', 'both', '自己']], sha: ['天医', '羊刃'] };
  }
}

export function baziTopic(c: BaziChart, t: Topic): TopicView {
  const day = c.pillars[2].gan;
  const plan = planOf(t, c.genderText === '男');
  const items: TopicView['items'] = [];
  const keys = new Set<string>();

  for (const [label, part, role] of plan.pillars) {
    const p = c.pillars.find((x) => x.label === label);
    if (!p) {
      items.push({ title: `${label} · ${role}`, text: '时辰不详，排不出这一柱。' });
      continue;
    }
    const hid = p.hidden.map((h) => `${h.gan}${h.shiShen}`).join('、');
    const gan = part === 'zhi' ? '' : label === '日柱' ? `天干${p.gan}是日主。` : `天干${p.gan}，${p.ganShiShen}。`;
    items.push({ title: `${part === 'zhi' ? `${label[0]}支` : label} · ${role}`, text: `${gan}地支${p.zhi}，藏${hid}。日主在这里是${p.diShi}${label !== '日柱' && c.kongWang.includes(p.zhi) ? '，落空亡' : ''}。` });
    if (part !== 'zhi') keys.add(`bz:${label}:gan`);
    if (part !== 'gan') keys.add(`bz:${label}:zhi`);
  }

  for (const [star, why] of plan.stars) {
    const names = STAR[star];
    const at: string[] = [];
    for (const p of c.pillars) {
      if (p.label !== '日柱' && names.includes(p.ganShiShen)) {
        at.push(`${p.label[0]}干${p.gan}${p.ganShiShen}`);
        keys.add(`bz:${p.label}:gan`);
      }
      p.hidden.forEach((h, i) => {
        if (!names.includes(h.shiShen)) return;
        at.push(`${p.label[0]}支${p.zhi}藏${h.gan}${h.shiShen}${i === 0 ? '（本气）' : ''}`);
        if (i === 0) keys.add(`bz:${p.label}:zhi`);
      });
    }
    // 看的这一年前后：所在大运（没起运就看当年起十年）里，哪些年的天干或地支本气是这个十神
    const from = c.currentDaYun?.startYear ?? c.year;
    const years = Array.from({ length: 10 }, (_, i) => from + i).filter((y) => {
      const gz = yearGanZhi(y);
      return names.includes(shiShen(day, gz[0])) || names.includes(shiShen(day, HIDDEN[gz[1]][0]));
    });
    const yun = c.currentDaYun && [c.currentDaYun.ganZhi[0], HIDDEN[c.currentDaYun.ganZhi[1]][0]].some((g) => names.includes(shiShen(day, g)));
    items.push({
      title: `${star} · ${names.join('、')}`,
      text: `${why}。${at.length ? `盘上在${at.join('，')}。` : '四柱里没有出现。'}${yun ? `${c.currentDaYun!.ganZhi}大运带${star}。` : ''}${years.length ? `${from}到${from + 9}年里，流年见${star}的是${years.join('、')}。` : ''}`,
    });
  }

  if (t === '事业') {
    const g = geJu(c);
    items.push({ title: `格局 · ${g.main}`, text: g.text });
  }
  if (t === '身体') {
    const s = riZhuStrength(c);
    items.push({ title: `日主 · ${c.dayMaster}`, text: `${s.level}。${WU_XING[c.dayMaster[1]]}` });
    const chars = c.pillars.flatMap((p) => [p.gan, p.zhi]);
    for (const w of ['木', '火', '土', '金', '水']) {
      const here = chars.filter((x) => WX[x] === w);
      items.push({ title: `${w} · ${WU_XING[w].match(/对应(.+?)、/)?.[1] ?? ''}`, text: here.length ? `八个字里有${here.length}个：${here.join('、')}。` : '八个字里没有，看藏干和岁运。' });
    }
  }

  const sha = shenSha(c).filter((x) => plan.sha.includes(x.name));
  if (sha.length) items.push({ title: '神煞', text: sha.map((x) => `${x.name}在${x.where.join('、')}，${x.text}`).join('') });
  return { items, keys: [...keys] };
}
