import type { Relation } from '../bazi/relations';
import { PLANET_NAMES, SIGNS, signLord, type PlanetId, type VedicChart, type VPlanet } from './chart';
import { vedicExtra } from './extra';

// 吠陀盘里的牵连：宫主落宫、合相、相位、互换、王者瑜伽等常见瑜伽、燃烧、落陷破解、五大人瑜伽、火星凶位、当前大运小运。
// 按帕拉夏拉体系的通行说法；相位用整宫制（所有星照第 7 宫，火星另照 4、8，木星 5、9，土星 3、10；罗睺计都只算合相）。

const TOPIC = ['', '本人', '钱财和家庭', '兄弟和勇气', '母亲和家宅', '子女和创造', '工作日常和健康', '婚姻伴侣', '变动和隐秘', '父亲和信仰', '事业地位', '收入和朋友', '花费和远方'];
const KENDRA = [1, 4, 7, 10];
const TRIKONA = [1, 5, 9];
const DUSTHANA = [6, 8, 12];
const EXALT: Partial<Record<PlanetId, number>> = { sun: 0, moon: 1, mars: 9, mercury: 5, jupiter: 3, venus: 11, saturn: 6 };
const COMBUST: Partial<Record<PlanetId, number>> = { moon: 12, mars: 17, mercury: 14, jupiter: 11, venus: 10, saturn: 15 };
const ASPECTS: Partial<Record<PlanetId, number[]>> = { sun: [7], moon: [7], mercury: [7], venus: [7], mars: [4, 7, 8], jupiter: [5, 7, 9], saturn: [3, 7, 10] };
const MAHAPURUSHA: Partial<Record<PlanetId, [string, string]>> = {
  mars: ['Ruchaka 瑜伽', '勇敢、有魄力和领导力，适合竞争、军警、体育、工程'],
  mercury: ['Bhadra 瑜伽', '聪明、口才好、学习力强，利商业、写作、教育'],
  jupiter: ['Hamsa 瑜伽', '品格端正、有智慧，受人尊敬，利教学、法律、宗教'],
  venus: ['Malavya 瑜伽', '有魅力和品味，生活舒适，利艺术、美与享受相关的事'],
  saturn: ['Sasa 瑜伽', '有耐力和组织力，能掌管众人，成就来得晚但稳'],
};

const N = (id: PlanetId) => PLANET_NAMES[id];
const pkey = (id: PlanetId) => `vd:planet:${N(id)}`;
const hkey = (h: number) => `vd:house:${h}`;
const hText = (h: number) => `第${h}宫（${TOPIC[h]}）`;
const dist = (from: number, to: number) => ((to - from + 12) % 12) + 1; // 从 from 星座数到 to 星座是第几宫

export function vedicRelations(c: VedicChart): Relation[] {
  const out: Relation[] = [];
  const P = c.planets;
  const by = (id: PlanetId) => P.find((p) => p.id === id)!;
  const lordOf = (h: number) => signLord((c.baseSign + h - 1) % 12);
  const housesRuled = (id: PlanetId) => [...Array(12)].map((_, i) => i + 1).filter((h) => lordOf(h) === id);
  const moon = by('moon');
  const real = P.filter((p) => p.id !== 'rahu' && p.id !== 'ketu');

  // 宫主落宫
  for (let h = 1; h <= 12; h++) {
    const lord = by(lordOf(h));
    const to = lord.house;
    let tone = '';
    if (h === to) tone = '宫主守本宫，这一宫的事稳固、自己做得了主。';
    else if (DUSTHANA.includes(to) && !DUSTHANA.includes(h)) tone = `落在难宫，${TOPIC[h]}方面多波折、要付出更多。`;
    else if (KENDRA.includes(to) || TRIKONA.includes(to)) tone = `落在${KENDRA.includes(to) ? '角宫' : '三方宫'}，位置有力${lord.dignity === '落陷' ? '，但星本身落陷，好坏参半' : '，力量能发挥出来'}。`;
    out.push({
      title: `${h === 1 ? '命主星' : `${h}宫主`}${N(lord.id)}落${to}宫`,
      text: `${hText(h)}的主星是${N(lord.id)}，落在${hText(to)}${lord.dignity ? `，${lord.dignity}` : ''}。「${TOPIC[h]}」和「${TOPIC[to]}」这两块连在一起。${tone}`,
      weight: h === 1 ? 9 : [7, 10].includes(h) ? 6 : [5, 9].includes(h) ? 5 : 2,
      keys: [pkey(lord.id), hkey(h), hkey(to)],
    });
  }

  // 合相
  for (let s = 0; s < 12; s++) {
    const here = P.filter((p) => p.sign === s);
    if (here.length < 2) continue;
    const ids = here.map((p) => p.id);
    const hasPair = (a: PlanetId, b: PlanetId) => ids.includes(a) && ids.includes(b);
    const notes: string[] = [];
    if (hasPair('sun', 'mercury')) notes.push('日水同宫成 Budha-Aditya 瑜伽，主聪明、表达力和学业');
    if (hasPair('moon', 'mars')) notes.push('月火同宫成 Chandra-Mangala 瑜伽，主赚钱的魄力，情绪也偏急');
    if (hasPair('moon', 'jupiter')) notes.push('月木同宫，是 Gaja-Kesari 的一种，主心胸宽厚、受人敬重');
    if (hasPair('venus', 'mars')) notes.push('金火同宫，感情热烈、吸引力强，也容易冲动');
    if (hasPair('saturn', 'mars')) notes.push('土火同宫，一个踩刹车一个踩油门，做事有阻力、易憋闷');
    for (const node of ['rahu', 'ketu'] as const) for (const lum of ['sun', 'moon'] as const) if (hasPair(node, lum)) notes.push(`${N(lum)}和${N(node)}同宫（Grahan 食相），${lum === 'sun' ? '自信和父亲方面' : '情绪和母亲方面'}容易被扰动`);
    if (hasPair('jupiter', 'rahu')) notes.push('木星与罗睺同宫（Guru-Chandala），信念和老师缘有偏，宜辨别真伪');
    const h = here[0].house;
    out.push({
      title: `${here.map((p) => N(p.id)).join('')}合相（${SIGNS[s]}，${h}宫）`,
      text: `${here.map((p) => N(p.id)).join('、')}同在${SIGNS[s]}，第${h}宫。同宫的星互相影响，一起作用在${TOPIC[h]}上。${notes.length ? `${notes.join('；')}。` : ''}`,
      weight: notes.length ? 6 : 4,
      keys: [...ids.map(pkey), hkey(h)],
    });
  }

  // 相位（整宫制）
  for (const p of real) {
    const hs = (ASPECTS[p.id] ?? [7]).map((d) => ((p.house + d - 2) % 12) + 1);
    const targets = hs.map((h) => {
      const inH = P.filter((x) => x.house === h);
      return `${h}宫${inH.length ? `（${inH.map((x) => N(x.id)).join('、')}）` : ''}`;
    });
    const hitsAsc = c.lagna && hs.includes(1);
    const hitsMoon = p.id !== 'moon' && hs.includes(moon.house);
    const benefic = p.id === 'jupiter' || p.id === 'venus';
    const malefic = p.id === 'saturn' || p.id === 'mars';
    out.push({
      title: `${N(p.id)}的相位`,
      text: `${N(p.id)}从${p.house}宫照${targets.join('、')}。${hitsAsc ? `照到上升，${benefic ? '对本人是保护和福气' : malefic ? '对本人带来压力和磨炼' : '影响本人的性格'}。` : ''}${hitsMoon ? `照到月亮，${benefic ? '情绪得到安慰' : malefic ? '情绪容易受压' : '牵动情绪'}。` : ''}`,
      weight: (hitsAsc || hitsMoon) && (benefic || malefic) ? 5 : 2,
      keys: [pkey(p.id), ...hs.map(hkey), ...P.filter((x) => hs.includes(x.house)).map((x) => pkey(x.id))],
    });
  }

  // 互换（Parivartana）
  for (let i = 0; i < real.length; i++) {
    for (let j = i + 1; j < real.length; j++) {
      const [a, b] = [real[i], real[j]];
      if (signLord(a.sign) === b.id && signLord(b.sign) === a.id) {
        out.push({ title: `${N(a.id)}${N(b.id)}互换`, text: `${N(a.id)}在${N(b.id)}的星座、${N(b.id)}在${N(a.id)}的星座，成互换（Parivartana）。两宫（${a.house}宫和${b.house}宫）紧密相连，像住进对方家里，力量互通，作用比合相还强。`, weight: 8, keys: [pkey(a.id), pkey(b.id), hkey(a.house), hkey(b.house)] });
      }
    }
  }

  // 王者瑜伽、Yogakaraka、财富瑜伽、逆转王者瑜伽
  const together = (a: VPlanet, b: VPlanet) => a.sign === b.sign || dist(a.sign, b.sign) === 7 || (signLord(a.sign) === b.id && signLord(b.sign) === a.id);
  const seen = new Set<string>();
  for (const k of [4, 7, 10, 1]) {
    for (const t of [5, 9, 1]) {
      if (k === t) continue;
      const [a, b] = [by(lordOf(k)), by(lordOf(t))];
      const tag = [a.id, b.id].sort().join();
      if (a.id === b.id || seen.has(tag) || !together(a, b)) continue;
      seen.add(tag);
      out.push({ title: `王者瑜伽（${N(a.id)}与${N(b.id)}）`, text: `角宫第${k}宫主${N(a.id)}和三方宫第${t}宫主${N(b.id)}${a.sign === b.sign ? '同宫' : dist(a.sign, b.sign) === 7 ? '对照' : '互换'}，成 Raja Yoga。主地位、权力和成就，走到这两颗星的大运小运时最显。`, weight: 8, keys: [pkey(a.id), pkey(b.id)] });
    }
  }
  for (const p of real) {
    const ruled = housesRuled(p.id);
    if (ruled.some((h) => [4, 7, 10].includes(h)) && ruled.some((h) => [5, 9].includes(h))) out.push({ title: `${N(p.id)}是 Yogakaraka`, text: `${N(p.id)}同时主管角宫和三方宫（第${ruled.join('、')}宫），是这张盘最吉的功能星（Yogakaraka），它的状态和它的大运特别重要。现在落${p.house}宫${p.dignity ? `，${p.dignity}` : ''}。`, weight: 8, keys: [pkey(p.id)] });
  }
  for (const w of [2, 11]) {
    for (const f of [5, 9]) {
      const [a, b] = [by(lordOf(w)), by(lordOf(f))];
      if (a.id !== b.id && a.sign === b.sign) out.push({ title: `财富瑜伽（${N(a.id)}与${N(b.id)}）`, text: `第${w}宫主${N(a.id)}和第${f}宫主${N(b.id)}同宫，成 Dhana Yoga，主积累财富的能力。`, weight: 6, keys: [pkey(a.id), pkey(b.id)] });
    }
  }
  for (const h of DUSTHANA) {
    const l = by(lordOf(h));
    if (DUSTHANA.includes(l.house) && l.house !== h) out.push({ title: `逆转王者瑜伽（${h}宫主${N(l.id)}）`, text: `难宫第${h}宫的主星${N(l.id)}落在另一个难宫第${l.house}宫，成 Viparita Raja Yoga，坏事抵消坏事，主逆境中翻身、对手自败。`, weight: 6, keys: [pkey(l.id), hkey(h), hkey(l.house)] });
  }

  // 以月亮看：Gaja-Kesari、Kemadruma
  const jup = by('jupiter');
  if (KENDRA.includes(dist(moon.sign, jup.sign))) out.push({ title: 'Gaja-Kesari 瑜伽', text: `木星在月亮起算的第${dist(moon.sign, jup.sign)}宫（角宫），成象狮瑜伽。主有智慧、有声望，遇事有人帮、能化险为夷。${jup.dignity === '落陷' ? '但木星落陷，力量打折。' : ''}`, weight: 7, keys: [pkey('jupiter'), pkey('moon')] });
  const besideMoon = P.filter((p) => !['sun', 'rahu', 'ketu', 'moon'].includes(p.id) && [2, 12].includes(dist(moon.sign, p.sign)));
  if (!besideMoon.length && !P.some((p) => p.id !== 'moon' && !['sun', 'rahu', 'ketu'].includes(p.id) && p.sign === moon.sign)) {
    const cancel = P.some((p) => !['rahu', 'ketu', 'moon'].includes(p.id) && KENDRA.includes(dist(moon.sign, p.sign)));
    out.push({ title: 'Kemadruma 瑜伽', text: `月亮前后两宫（第2、12宫）都没有行星，月亮孤立，主内心孤单、缺少依靠感。${cancel ? '不过月亮的角宫有行星，这个瑜伽被部分抵消。' : ''}`, weight: cancel ? 4 : 6, keys: [pkey('moon')] });
  }

  // 燃烧
  const sun = by('sun');
  for (const p of P) {
    const orb = COMBUST[p.id];
    if (!orb) continue;
    const d = Math.abs((((p.lon - sun.lon) % 360) + 540) % 360 - 180);
    const lim = p.retro && p.id === 'mercury' ? 12 : p.retro && p.id === 'venus' ? 8 : orb;
    if (d < lim) out.push({ title: `${N(p.id)}燃烧`, text: `${N(p.id)}离太阳只有${d.toFixed(1)}°，在燃烧范围（${lim}°）内，被太阳的光盖住，它代表的事（${housesRuled(p.id).map((h) => TOPIC[h]).join('、')}）不容易被看见、发挥受限。`, weight: 5, keys: [pkey(p.id), pkey('sun')] });
  }

  // 入旺、入庙的五大人瑜伽；落陷与破解（Neecha Bhanga）
  const kendraOf = (sign: number) => (c.lagna && KENDRA.includes(dist(c.lagna.sign, sign))) || KENDRA.includes(dist(moon.sign, sign));
  for (const p of real) {
    const mp = MAHAPURUSHA[p.id];
    if (mp && (p.dignity === '入旺' || p.dignity === '入庙') && KENDRA.includes(p.house)) out.push({ title: `${mp[0]}（${N(p.id)}）`, text: `${N(p.id)}${p.dignity}又落在角宫第${p.house}宫，成五大人瑜伽中的${mp[0]}：${mp[1]}。`, weight: 8, keys: [pkey(p.id)] });
    if (p.dignity !== '落陷') continue;
    const dispositor = by(signLord(p.sign));
    const exaltLord = P.find((x) => EXALT[x.id] === p.sign);
    const reasons: string[] = [];
    if (kendraOf(dispositor.sign)) reasons.push(`所在星座的主星${N(dispositor.id)}在上升或月亮的角宫`);
    if (exaltLord && kendraOf(exaltLord.sign)) reasons.push(`在这个星座入旺的${N(exaltLord.id)}在上升或月亮的角宫`);
    if (KENDRA.includes(p.house)) reasons.push('它自己落在角宫');
    out.push({
      title: `${N(p.id)}落陷${reasons.length ? '有破' : '无破'}`,
      text: `${N(p.id)}在${SIGNS[p.sign]}落陷，力量最弱。${reasons.length ? `但${reasons.join('，')}，成落陷破解（Neecha Bhanga），先抑后扬，经过磨炼反而有成就。` : '没有落陷破解的条件，它主管的事（' + housesRuled(p.id).map((h) => TOPIC[h]).join('、') + '）要多下功夫。'}`,
      weight: reasons.length ? 7 : 6,
      keys: [pkey(p.id), hkey(p.house)],
    });
  }

  // 火星凶位、罗计轴线
  const mars = by('mars');
  if (c.lagna && [1, 2, 4, 7, 8, 12].includes(mars.house)) out.push({ title: '火星凶位（Mangal Dosha）', text: `火星在上升起算的第${mars.house}宫，属常说的火星凶位，主婚姻里火气大、易争执。${mars.dignity === '入庙' || mars.dignity === '入旺' ? '火星入庙或入旺，凶性减轻。' : ''}很多流派有化解条件（如伴侣也有、或火星在自己星座），只作参考。`, weight: 4, keys: [pkey('mars'), hkey(7)] });
  const [rahu, ketu] = [by('rahu'), by('ketu')];
  out.push({ title: `罗计轴线 ${rahu.house}–${ketu.house} 宫`, text: `罗睺在${hText(rahu.house)}，计都在${hText(ketu.house)}。这辈子的渴望和功课在${TOPIC[rahu.house]}，容易执着、想要更多；${TOPIC[ketu.house]}是前世带来的熟悉领域，容易看淡或放手。`, weight: 6, keys: [pkey('rahu'), pkey('ketu'), hkey(rahu.house), hkey(ketu.house)] });

  // 当前大运、小运
  if (c.currentMd) {
    const md = by(c.currentMd.lord);
    const ad = c.currentAd ? by(c.currentAd.lord) : null;
    const rel = ad ? dist(md.sign, ad.sign) : 0;
    const mdRuled = housesRuled(md.id);
    const mdLord = signLord(md.sign);
    out.push({
      title: `当前${N(md.id)}大运${ad ? ` · ${N(ad.id)}小运` : ''}`,
      text: `正在走${N(md.id)}大运。${N(md.id)}落${md.house}宫${md.dignity ? `、${md.dignity}` : ''}，${mdRuled.length ? `主管第${mdRuled.join('、')}宫` : `是影子星，不主管宫位，借所在星座的主星${N(mdLord)}行事（${N(mdLord)}主第${housesRuled(mdLord).join('、')}宫）`}，这几年的重心在${[md.house, ...(mdRuled.length ? mdRuled : housesRuled(mdLord))].filter((v, i, a) => a.indexOf(v) === i).map((h) => TOPIC[h]).join('、')}。${ad ? `小运${N(ad.id)}落${ad.house}宫，在大运主星起算的第${rel}宫，${[6, 8, 12].includes(rel) ? '两星位置相克（6/8/12），这段小运多摩擦、要稳着走' : [1, 4, 5, 7, 9, 10].includes(rel) ? '两星位置相合，这段小运顺手' : '两星关系平常'}。` : ''}`,
      weight: 9,
      keys: [pkey(md.id), ...(ad ? [pkey(ad.id)] : []), hkey(md.house)],
    });
  }

  out.push(...vedicExtra(c));
  return out.sort((a, b) => b.weight - a.weight);
}

