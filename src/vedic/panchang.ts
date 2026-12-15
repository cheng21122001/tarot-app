import type { VedicChart } from './chart';

// 出生时刻的 Panchang（五支历）：Vara 星期、Tithi 月相日、Nakshatra 月亮星宿、Yoga 日月合、Karana 半月相日。
// 星宿已经在盘上，这里算另外四项。只给名称、来历和象征，不判断好坏。

const TITHI = ['Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi'];
const TITHI_DEITY = ['火神阿耆尼', '梵天', '高丽女神', '象头神', '蛇神', '战神室建陀', '太阳神苏利耶', '湿婆', '杜尔迦女神', '死神阎摩', '众神毗湿婆提婆', '毗湿奴', '爱神迦摩', '湿婆（迦利）'];
const TITHI_GROUP = ['Nanda（欢喜）', 'Bhadra（安稳）', 'Jaya（胜）', 'Rikta（空）', 'Purna（满）'];

const YOGA: [string, string][] = [
  ['Vishkambha', '支柱'], ['Priti', '喜爱'], ['Ayushman', '长寿'], ['Saubhagya', '好运'], ['Shobhana', '光彩'], ['Atiganda', '大关口'],
  ['Sukarma', '善业'], ['Dhriti', '坚持'], ['Shula', '尖矛'], ['Ganda', '关口'], ['Vriddhi', '增长'], ['Dhruva', '恒定'],
  ['Vyaghata', '打击'], ['Harshana', '欢喜'], ['Vajra', '金刚杵'], ['Siddhi', '成就'], ['Vyatipata', '剧变'], ['Variyana', '舒适'],
  ['Parigha', '门闩'], ['Shiva', '湿婆'], ['Siddha', '已成'], ['Sadhya', '可成'], ['Shubha', '美好'], ['Shukla', '洁白'],
  ['Brahma', '梵天'], ['Indra', '因陀罗'], ['Vaidhriti', '分离'],
];

const KARANA: [string, string][] = [
  ['Bava', '狮'], ['Balava', '豹'], ['Kaulava', '猪'], ['Taitila', '驴'], ['Gara', '象'], ['Vanija', '牛'], ['Vishti', '母鸡，也叫 Bhadra'],
];
const FIXED_KARANA: Record<number, [string, string]> = { 0: ['Kimstughna', '虫'], 57: ['Shakuni', '鸟'], 58: ['Chatushpada', '四足兽'], 59: ['Naga', '蛇'] };

const VARA: [string, string, string][] = [
  ['Ravivara', '星期日', '太阳'], ['Somavara', '星期一', '月亮'], ['Mangalavara', '星期二', '火星'], ['Budhavara', '星期三', '水星'],
  ['Guruvara', '星期四', '木星'], ['Shukravara', '星期五', '金星'], ['Shanivara', '星期六', '土星'],
];

export interface PanchangItem { label: string; value: string; text: string }

export const PANCHANG_NOTE = 'Panchang 是印度历书的五个要素：星期（Vara）、月相日（Tithi）、月亮星宿（Nakshatra）、日月合（Yoga）、半月相日（Karana）。出生时刻的五项合起来看出生那天的天时，常用来择日和看先天倾向。';

export function panchang(c: VedicChart): PanchangItem[] {
  const sun = c.planets.find((p) => p.id === 'sun')!.lon;
  const moon = c.moon.lon;
  const diff = (moon - sun + 360) % 360;

  const t = Math.floor(diff / 12); // 0–29
  const waxing = t < 15;
  const n = t % 15; // 0–14
  const tName = n === 14 ? (waxing ? 'Purnima' : 'Amavasya') : TITHI[n];
  const tDeity = n === 14 ? (waxing ? '月神苏摩' : '祖灵') : TITHI_DEITY[n];
  const tithi: PanchangItem = {
    label: 'Tithi',
    value: `${waxing ? '白半月' : '黑半月'}第${n + 1}日 ${tName}`,
    text: `月亮比太阳超前 ${diff.toFixed(1)}°，每 12° 是一个 Tithi，一个朔望月共 30 个。${waxing ? '白半月（Shukla）是月亮由缺到圆' : '黑半月（Krishna）是月亮由圆到缺'}。这一日叫 ${tName}，守护神是${tDeity}${n === 14 ? `，${waxing ? '满月' : '新月'}当天` : `，属 ${TITHI_GROUP[n % 5]} 一类`}。`,
  };

  const y = Math.floor(((sun + moon) % 360) / (360 / 27));
  const yoga: PanchangItem = {
    label: 'Yoga',
    value: `${YOGA[y][0]}（${YOGA[y][1]}）`,
    text: `太阳和月亮的黄经相加，每 13°20′ 一个 Yoga，共 27 个。这是第 ${y + 1} 个，名字意思是「${YOGA[y][1]}」。`,
  };

  const k = Math.floor(diff / 6); // 0–59
  const [kName, kAnimal] = FIXED_KARANA[k] ?? KARANA[(k - 1) % 7];
  const karana: PanchangItem = {
    label: 'Karana',
    value: kName,
    text: `半个 Tithi 是一个 Karana（6°）。共 11 种：7 种轮流出现的「活动」Karana，和 4 种在新月前后固定出现的「固定」Karana。${kName} 是${FIXED_KARANA[k] ? '固定' : '活动'}的一种，象征动物是${kAnimal}。`,
  };

  const m = c.birthText.match(/(\d+)年(\d+)月(\d+)日/);
  const wd = m ? new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).getUTCDay() : 0;
  const [vName, vZh, vLord] = VARA[wd];
  const vara: PanchangItem = {
    label: 'Vara',
    value: `${vName}（${vZh}）`,
    text: `出生那天是${vZh}，由${vLord}主管。印度历的一天从日出算起，日出前出生的人传统上算前一天，这里按钟表日期给。`,
  };

  return [vara, tithi, yoga, karana];
}

// 查词用：所有名字一次列出。
export const PANCHANG_TERMS: Record<string, string> = {
  Tithi: '月相日。月亮比太阳每超前 12° 是一个 Tithi，一个朔望月 30 个，分白半月（由缺到圆）和黑半月（由圆到缺）。',
  Yoga: '日月合。太阳和月亮的黄经相加，每 13°20′ 一个，共 27 个，各有名字。',
  Karana: '半月相日。半个 Tithi 是一个 Karana，共 11 种，7 种轮流出现，4 种固定在新月前后。',
  Vara: '星期。七天各由一颗星主管：日、月、火、水、木、金、土。',
  Panchang: PANCHANG_NOTE,
  ...Object.fromEntries(YOGA.map(([en, zh], i) => [`${en} Yoga`, `第 ${i + 1} 个 Yoga，名字意思是「${zh}」。`])),
  ...Object.fromEntries([...KARANA, ...Object.values(FIXED_KARANA)].map(([en, a]) => [`${en} Karana`, `象征动物是${a}。`])),
};
