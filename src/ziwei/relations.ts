import { astro } from 'iztro';
import type { Relation } from '../bazi/relations';
import type { ZiweiInput } from './input';

// 紫微盘里的牵连：生年四化、宫干飞化（自化、忌冲）、落陷有没有被化解、夹宫、命宫三方四正、常见格局。
// 四化表和 iztro 默认一致（庚干：阳武阴同）。飞化按四化派常见用法，只取宫干四化落在哪宫、是否自化、化忌冲哪宫。

type Palace = ReturnType<typeof astro.bySolar>['palaces'][number];

const MUT = ['禄', '权', '科', '忌'] as const;
export const STEM_MUT: Record<string, string[]> = {
  甲: ['廉贞', '破军', '武曲', '太阳'], 乙: ['天机', '天梁', '紫微', '太阴'], 丙: ['天同', '天机', '文昌', '廉贞'], 丁: ['太阴', '天同', '天机', '巨门'],
  戊: ['贪狼', '太阴', '右弼', '天机'], 己: ['武曲', '贪狼', '天梁', '文曲'], 庚: ['太阳', '武曲', '太阴', '天同'], 辛: ['巨门', '太阳', '文曲', '文昌'],
  壬: ['天梁', '紫微', '左辅', '武曲'], 癸: ['破军', '巨门', '太阴', '贪狼'],
};
const MUT_MEAN: Record<string, string> = { 禄: '财禄、机会和顺遂', 权: '掌控、主导和能力', 科: '名声、贵人和体面', 忌: '执着、亏欠和阻碍' };
const PALACE_SHORT: Record<string, string> = {
  命宫: '本人', 兄弟: '兄弟朋友', 夫妻: '感情婚姻', 子女: '子女晚辈', 财帛: '钱财', 疾厄: '身体', 迁移: '外出和社交', 仆役: '朋友同事', 官禄: '事业', 田宅: '家宅房产', 福德: '精神和福分', 父母: '父母长辈',
};
const JI = ['禄存', '左辅', '右弼', '天魁', '天钺', '文昌', '文曲'];
const SHA = ['擎羊', '陀罗', '火星', '铃星', '地空', '地劫'];
const JIA_PAIRS: [string, string, string, string][] = [
  ['擎羊', '陀罗', '羊陀夹', '前后受煞星夹制，做事受牵制、压力大'],
  ['火星', '铃星', '火铃夹', '前后受火铃夹，情绪急躁、易有突发的事'],
  ['地空', '地劫', '空劫夹', '前后受空劫夹，容易落空、破耗'],
  ['左辅', '右弼', '左右夹', '前后有左辅右弼夹辅，得人帮助'],
  ['文昌', '文曲', '昌曲夹', '前后有文昌文曲夹，利文书、学业、名声'],
  ['天魁', '天钺', '魁钺夹', '前后有天魁天钺夹，贵人多'],
];

const pname = (p: Palace) => (p.name.endsWith('宫') ? p.name : `${p.name}宫`);
const short = (p: Palace) => PALACE_SHORT[p.name] ?? p.name;
const starsOf = (p: Palace) => [...p.majorStars, ...p.minorStars];
const has = (p: Palace, n: string) => starsOf(p).some((s) => s.name === n);
const pk = (p: Palace) => `zw:palace:${p.name}`;
const sk = (n: string) => `zw:star:${n}`;

export function ziweiRelations(i: ZiweiInput): Relation[] {
  const a = i.birthdayType === 'solar'
    ? astro.bySolar(i.birthday, i.birthTime, i.gender, true, 'zh-CN')
    : astro.byLunar(i.birthday, i.birthTime, i.gender, i.isLeapMonth, true, 'zh-CN');
  const P = a.palaces as Palace[];
  const at = (k: number) => P[((k % 12) + 12) % 12];
  const idx = (p: Palace) => P.indexOf(p);
  const sanFang = (p: Palace) => [at(idx(p) + 4), at(idx(p) + 8), at(idx(p) + 6)]; // 两个三合宫和对宫
  const where = (star: string) => P.find((p) => has(p, star));
  const out: Relation[] = [];
  const ming = P.find((p) => p.name === '命宫')!;

  // 生年四化
  for (const p of P) {
    for (const s of starsOf(p)) {
      if (!s.mutagen) continue;
      const m = s.mutagen as string;
      out.push({
        title: `生年化${m}：${s.name}在${pname(p)}`,
        text: `${s.name}化${m}落在${pname(p)}。生年四化是一生的底色，化${m}主${MUT_MEAN[m]}，落在${short(p)}这一块。${m === '忌' ? `也是这辈子最放不下、最需要用心经营的地方；化忌同时冲对宫${pname(at(idx(p) + 6))}（${short(at(idx(p) + 6))}）。` : ''}`,
        weight: m === '忌' ? 9 : m === '禄' ? 8 : 6,
        keys: [sk(s.name), pk(p), ...(m === '忌' ? [pk(at(idx(p) + 6))] : [])],
      });
    }
  }

  // 宫干飞化
  for (const p of P) {
    const stars = STEM_MUT[p.heavenlyStem];
    if (!stars) continue;
    const targets = stars.map((s) => where(s));
    const parts = stars.map((s, k) => {
      const t = targets[k];
      return t ? `化${MUT[k]}${s}入${t === p ? '本宫（自化）' : pname(t)}` : `化${MUT[k]}${s}`;
    });
    const jiT = targets[3];
    const notes: string[] = [];
    targets.forEach((t, k) => {
      if (t === p) notes.push(`自化${MUT[k]}：${short(p)}方面的${MUT_MEAN[MUT[k]]}${MUT[k] === '忌' ? '来了又走，留不住，容易自己耗掉' : MUT[k] === '禄' ? '来得快也散得快，不太守得住' : '由自己发起，外显出来'}。`);
    });
    if (jiT && jiT !== p) {
      const opp = at(idx(jiT) + 6);
      if (jiT === ming) notes.push(`化忌入命宫：${short(p)}的事最终压到自己身上，是你放心不下的牵挂。`);
      if (opp === ming) notes.push(`化忌冲命宫：${short(p)}方面的事会反过来冲击你自己，带来压力。`);
      else if (jiT !== ming) notes.push(`化忌入${pname(jiT)}、冲${pname(opp)}，${short(p)}的事对${short(jiT)}有亏欠、对${short(opp)}有冲击。`);
    }
    const lu = targets[0];
    if (lu && lu !== p && lu === ming) notes.push(`化禄入命：${short(p)}会给你带来好处和机缘。`);
    out.push({
      title: `${pname(p)}飞化（宫干${p.heavenlyStem}）`,
      text: `${parts.join('，')}。${notes.join('')}`,
      weight: p === ming ? 8 : notes.some((n) => n.includes('命宫') || n.includes('自化忌')) ? 7 : targets.includes(p) ? 5 : 2,
      keys: [pk(p), ...targets.filter((t): t is Palace => Boolean(t)).map(pk), ...stars.map(sk)],
    });
  }

  // 落陷的主星有没有被化解
  for (const p of P) {
    for (const s of p.majorStars) {
      if (s.brightness !== '陷' && s.brightness !== '不') continue;
      const same = starsOf(p);
      const around = sanFang(p).flatMap(starsOf);
      const helpSame = same.filter((x) => JI.includes(x.name) || (x.mutagen && x.mutagen !== '忌')).map((x) => (x.mutagen && !JI.includes(x.name) ? `${x.name}化${x.mutagen}` : x.name));
      const helpAround = around.filter((x) => JI.includes(x.name) || (x.mutagen && x.mutagen !== '忌')).map((x) => (x.mutagen && !JI.includes(x.name) ? `${x.name}化${x.mutagen}` : x.name));
      const harm = [...same, ...around].filter((x) => SHA.includes(x.name) || x.mutagen === '忌').map((x) => (x.mutagen === '忌' ? `${x.name}化忌` : x.name));
      const selfLu = s.mutagen && s.mutagen !== '忌';
      let text = `${s.name}${s.brightness === '陷' ? '落陷' : '不得地'}在${pname(p)}，本身力量不足，容易显出缺点。`;
      if (selfLu) text += `但它自己化${s.mutagen}，化吉可以补弱，落陷的问题减轻不少。`;
      if (helpSame.length) text += `同宫有${[...new Set(helpSame)].join('、')}，力量最直接，可以化解。`;
      if (helpAround.length) text += `三方四正会到${[...new Set(helpAround)].join('、')}，有外援，缺点被缓和。`;
      if (!selfLu && !helpSame.length && !helpAround.length) text += '同宫和三方四正都没有吉星来救，落陷的缺点比较明显。';
      if (harm.length) text += `又见${[...new Set(harm)].join('、')}，${helpSame.length || helpAround.length || selfLu ? '吉凶互见，好坏都会出现' : '煞忌加重，这一宫要多留意'}。`;
      const solved = selfLu || helpSame.length > 0 || helpAround.length > 0;
      out.push({ title: `${s.name}落陷${solved ? '有解' : '无解'}`, text, weight: p === ming ? 8 : solved ? 4 : 6, keys: [sk(s.name), pk(p)] });
    }
  }

  // 夹宫
  for (const p of P) {
    const [prev, next] = [at(idx(p) - 1), at(idx(p) + 1)];
    for (const [x, y, title, mean] of JIA_PAIRS) {
      if (!((has(prev, x) && has(next, y)) || (has(prev, y) && has(next, x)))) continue;
      if (title === '羊陀夹' && has(p, '禄存')) continue; // 禄存必被羊陀所夹，不另列
      const jiHere = starsOf(p).find((s) => s.mutagen === '忌');
      const t = jiHere && title === '羊陀夹' ? '羊陀夹忌' : title;
      out.push({
        title: `${t}${pname(p)}`,
        text: `${pname(p)}左右两宫分别是${x}和${y}，成${title}：${mean}。${jiHere && title === '羊陀夹' ? `本宫又有${jiHere.name}化忌，成羊陀夹忌，是比较重的组合，${short(p)}方面压力集中。` : ''}`,
        weight: t === '羊陀夹忌' ? 8 : p === ming ? 7 : 3,
        keys: [pk(p), sk(x), sk(y)],
      });
    }
  }

  // 命宫三方四正
  const mingAround = [ming, ...sanFang(ming)];
  const mingStars = mingAround.flatMap(starsOf);
  const good = [...new Set(mingStars.filter((s) => JI.includes(s.name)).map((s) => s.name))];
  const bad = [...new Set(mingStars.filter((s) => SHA.includes(s.name)).map((s) => s.name))];
  const muts = mingStars.filter((s) => s.mutagen).map((s) => `${s.name}化${s.mutagen}`);
  out.push({
    title: '命宫三方四正',
    text: `命宫、财帛、官禄、迁移四宫合看。${good.length ? `会到吉星${good.join('、')}。` : '没有六吉和禄存会照。'}${bad.length ? `会到煞星${bad.join('、')}。` : '没有六煞会照。'}${muts.length ? `四化有${muts.join('、')}。` : ''}${good.length > bad.length ? '吉多于煞，格局较稳，做事有助力。' : bad.length > good.length ? '煞多于吉，人生多磨炼，要靠自己硬拼。' : '吉煞相当，好坏参半。'}`,
    weight: 9,
    keys: mingAround.map(pk),
  });

  // 命无正曜
  if (!ming.majorStars.length) {
    const opp = at(idx(ming) + 6);
    out.push({ title: '命无正曜', text: `命宫没有主星，叫命无正曜，借对宫${pname(opp)}的${opp.majorStars.map((s) => s.name).join('、') || '星'}来看，力量打折。主性格可塑、受环境影响大，早年多变动。`, weight: 8, keys: [pk(ming), pk(opp)] });
  }

  // 常见格局
  const mingMajor = ming.majorStars.map((s) => s.name);
  if (has(ming, '紫微') && has(ming, '天府')) out.push({ title: '紫府同宫', text: '紫微天府同在命宫，帝星和财库星同守，主稳重有气度、能守成，见吉星更好；过于保守、顾面子是短处。', weight: 7, keys: [pk(ming), sk('紫微'), sk('天府')] });
  if (mingMajor.some((n) => ['七杀', '破军', '贪狼'].includes(n))) out.push({ title: '杀破狼', text: `命宫有${mingMajor.filter((n) => ['七杀', '破军', '贪狼'].includes(n)).join('、')}，七杀、破军、贪狼三星必在三方四正相会，成杀破狼格局。主人生变动大、敢闯敢拼，适合开创和竞争性强的事。`, weight: 7, keys: [pk(ming), sk('七杀'), sk('破军'), sk('贪狼')] });
  if (['天机', '太阴', '天同', '天梁'].every((n) => mingAround.some((p) => has(p, n)))) out.push({ title: '机月同梁', text: '天机、太阴、天同、天梁在命宫三方四正会齐，成机月同梁格。主心思细、重安稳，适合在机构里做规划、管理、服务类的工作。', weight: 7, keys: [pk(ming), sk('天机'), sk('太阴'), sk('天同'), sk('天梁')] });
  const caiGuan = [at(idx(ming) + 4), at(idx(ming) + 8)];
  if (caiGuan.some((p) => has(p, '天府')) && caiGuan.some((p) => has(p, '天相'))) out.push({ title: '府相朝垣', text: '天府、天相在财帛和官禄两宫朝拱命宫，成府相朝垣。主得人扶持、衣食稳定，事业上容易有稳定的平台。', weight: 6, keys: [pk(ming), sk('天府'), sk('天相')] });
  for (const p of P) {
    if (has(p, '贪狼') && (has(p, '火星') || has(p, '铃星'))) out.push({ title: `${has(p, '火星') ? '火' : '铃'}贪格（${pname(p)}）`, text: `贪狼和${has(p, '火星') ? '火星' : '铃星'}同在${pname(p)}，成${has(p, '火星') ? '火贪' : '铃贪'}格，主突发的机会和横财，来得快，也要防来得快去得快。${p === ming ? '在命宫，力量最显。' : `应在${short(p)}方面。`}`, weight: p === ming ? 7 : 5, keys: [pk(p), sk('贪狼'), sk(has(p, '火星') ? '火星' : '铃星')] });
    const luHere = starsOf(p).find((s) => s.name === '禄存' || s.mutagen === '禄');
    if (has(p, '天马') && luHere) out.push({ title: `禄马交驰（${pname(p)}）`, text: `天马和${luHere.name === '禄存' ? '禄存' : `${luHere.name}化禄`}同在${pname(p)}，成禄马交驰，主动中得财，利在外奔波、出差、跨地域发展。`, weight: p === ming || p.name === '财帛' || p.name === '迁移' ? 7 : 5, keys: [pk(p), sk('天马'), sk(luHere.name)] });
    if (has(p, '太阳') && has(p, '太阴')) out.push({ title: `日月同宫（${pname(p)}）`, text: `太阳太阴同在${pname(p)}（丑或未），一明一暗，主性格有两面、情绪起伏，能兼顾理性和感性。`, weight: p === ming ? 6 : 3, keys: [pk(p), sk('太阳'), sk('太阴')] });
  }
  const luCun = mingAround.find((p) => has(p, '禄存'));
  const huaLu = mingAround.flatMap(starsOf).find((s) => s.mutagen === '禄');
  if (luCun && huaLu) out.push({ title: '双禄会命', text: `禄存和${huaLu.name}化禄都在命宫三方四正，叫双禄，财源有两路、得财较顺。${starsOf(luCun).some((s) => s.mutagen === '禄') ? '两禄同宫，力量更集中。' : ''}`, weight: 7, keys: [pk(ming), sk('禄存'), sk(huaLu.name)] });

  // 更多格局（参考 FANzR-arch/Numerologist_skills 的格局表，MIT）：按主星庙旺、吉星加会、煞忌破格判成格、接近还是被破。
  const BRIGHT = ['庙', '旺', '得'];
  const allIn = (ps: Palace[]) => ps.flatMap(starsOf);
  const judge = (stars: string[], ps: Palace[]) => {
    const list = allIn(ps);
    const good = list.filter((s) => JI.includes(s.name) || (s.mutagen && s.mutagen !== '忌')).length;
    const bad = list.filter((s) => SHA.includes(s.name) || s.mutagen === '忌').length;
    const dim = stars.filter((n) => list.some((s) => s.name === n && s.brightness && !BRIGHT.includes(s.brightness)));
    if (dim.length || bad > good + 1) return { tag: '被破', note: `${dim.length ? `${dim.join('、')}不在庙旺，` : ''}吉星${good}、煞忌${bad}，格局打折` };
    if (good >= bad) return { tag: '成格', note: `主星有力，吉星${good}、煞忌${bad}，吉多于煞` };
    return { tag: '接近', note: `吉星${good}、煞忌${bad}，有这个格的意味，但不纯` };
  };
  const push = (name: string, stars: string[], ps: Palace[], mean: string, weight = 7) => {
    const j = judge(stars, ps);
    out.push({ title: `${name}（${j.tag}）`, text: `${mean}${j.note}。`, weight: j.tag === '被破' ? weight - 1 : weight, keys: [pk(ming), ...stars.map(sk)] });
  };
  if (has(ming, '紫微') && has(ming, '七杀')) push('紫杀同宫', ['紫微', '七杀'], mingAround, '紫微七杀同在命宫，魄力大、敢担事，适合带队或开创；吉多成大器，煞重易走极端。');
  if (has(ming, '武曲') && has(ming, '天府')) push('武府同宫', ['武曲', '天府'], mingAround, '武曲天府同在命宫，理财守成能力强，适合稳健积累。');
  if (mingAround.some((p) => has(p, '太阳')) && mingAround.some((p) => has(p, '太阴'))) {
    const [ri, yue] = [allIn(mingAround).find((x) => x.name === '太阳'), allIn(mingAround).find((x) => x.name === '太阴')];
    if (ri && yue && BRIGHT.includes(ri.brightness ?? '') && BRIGHT.includes(yue.brightness ?? '')) push('日月并明', ['太阳', '太阴'], mingAround, '太阳太阴都在命宫三方四正且都明亮，阴阳协调，名望与生活质量兼顾。');
  }
  for (const p of mingAround) if (has(p, '太阳') && has(p, '巨门')) push('日照雷门', ['太阳', '巨门'], mingAround, `太阳巨门同在${pname(p)}，口才、表达、传播力强；太阳得势才算真照，遇化忌则是非也多。`);
  if (['太阳', '天梁', '文昌'].every((n) => mingAround.some((p) => has(p, n))) && (mingAround.some((p) => has(p, '禄存')) || allIn(mingAround).some((x) => x.mutagen === '禄'))) push('阳梁昌禄', ['太阳', '天梁', '文昌'], mingAround, '太阳、天梁、文昌和禄在命宫三方四正会齐，利学术、考试、公职和名誉。', 8);
  const mutsAround = allIn(mingAround).map((x) => String(x.mutagen ?? '')).filter(Boolean);
  if (['禄', '权', '科'].every((m) => mutsAround.includes(m))) push('三奇加会', [], mingAround, '化禄、化权、化科都在命宫三方四正，资源、执行力和名声同时发力；仍要看是否见煞忌。', 8);
  for (const p of [ming, at(idx(ming) + 8), at(idx(ming) + 6)]) {
    const ji = starsOf(p).find((x) => x.mutagen === '忌' && (x.name === '巨门' || x.name === '天机'));
    if (ji) out.push({ title: `巨机化忌（${pname(p)}）`, text: `${ji.name}化忌落${pname(p)}${p === at(idx(ming) + 6) ? '，冲命宫' : ''}，想法多、纠结重，口舌多、判断成本高；化忌也代表特别在意、容易卡住的地方。`, weight: 7, keys: [pk(p), sk(ji.name)] });
  }
  if (mingAround.some((p) => has(p, '廉贞') && has(p, '七杀'))) push('廉贞七杀', ['廉贞', '七杀'], mingAround, '廉贞七杀同宫会照命宫，人生起伏大，进取心与风险承受并存。');
  for (const p of P) {
    if (!has(p, '天相')) continue;
    const [a, b] = [at(idx(p) - 1), at(idx(p) + 1)];
    const xing = (q: Palace) => has(q, '擎羊');
    const ji = (q: Palace) => starsOf(q).some((x) => x.mutagen === '忌');
    if ((xing(a) && ji(b)) || (xing(b) && ji(a))) out.push({ title: `刑忌夹印（${pname(p)}）`, text: `天相在${pname(p)}，左右一边是擎羊（刑）、一边是化忌，成刑忌夹印，名声、事业和评价容易承压。`, weight: p === ming || p.name === '官禄' ? 8 : 5, keys: [pk(p), sk('天相')] });
  }

  return out.sort((x, y) => y.weight - x.weight);
}
