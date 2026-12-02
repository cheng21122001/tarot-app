import type { BaziChart } from './chart';
import { riZhuStrength } from './strength';
import { tiaoHou } from './tiaohou';

// 八字盘里字与字之间的关系：干合、干冲、支合、三合、三会、冲、刑、害、破、暗合、通根透干、空亡，以及当前大运和今年流年对原局的引动。
// 规则按子平法通行说法；流派分歧处取最常见的一种，在说明里写明。只讲成立条件和牵涉的柱，不判断吉凶。

export interface Relation {
  title: string; // 如「丙辛合」
  text: string;
  weight: number; // 越大越重要，用来排「盘中要点」
  keys: string[]; // 牵涉到的字，格式 bz:年柱:gan / bz:日柱:zhi / bz:大运 / bz:流年
}

type Slot = { key: string; label: string; ch: string; idx: number }; // idx 为柱的位置，用来判断相邻

export const WX: Record<string, string> = {
  甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水',
  寅: '木', 卯: '木', 巳: '火', 午: '火', 辰: '土', 戌: '土', 丑: '土', 未: '土', 申: '金', 酉: '金', 亥: '水', 子: '水',
};

export const GAN_HE: [string, string, string][] = [['甲', '己', '土'], ['乙', '庚', '金'], ['丙', '辛', '水'], ['丁', '壬', '木'], ['戊', '癸', '火']];
export const GAN_CHONG: [string, string][] = [['甲', '庚'], ['乙', '辛'], ['丙', '壬'], ['丁', '癸']];
export const ZHI_HE: [string, string, string][] = [['子', '丑', '土'], ['寅', '亥', '木'], ['卯', '戌', '火'], ['辰', '酉', '金'], ['巳', '申', '水'], ['午', '未', '火']];
export const SAN_HE: [string, string, string, string][] = [['申', '子', '辰', '水'], ['亥', '卯', '未', '木'], ['寅', '午', '戌', '火'], ['巳', '酉', '丑', '金']];
const SAN_HUI: [string, string, string, string][] = [['寅', '卯', '辰', '木'], ['巳', '午', '未', '火'], ['申', '酉', '戌', '金'], ['亥', '子', '丑', '水']];
export const CHONG: [string, string][] = [['子', '午'], ['丑', '未'], ['寅', '申'], ['卯', '酉'], ['辰', '戌'], ['巳', '亥']];
export const HAI: [string, string][] = [['子', '未'], ['丑', '午'], ['寅', '巳'], ['卯', '辰'], ['申', '亥'], ['酉', '戌']];
const PO: [string, string][] = [['子', '酉'], ['卯', '午'], ['辰', '丑'], ['未', '戌'], ['寅', '亥'], ['巳', '申']];
const AN_HE: [string, string][] = [['卯', '申'], ['午', '亥'], ['寅', '丑']];
const SELF_XING = ['辰', '午', '酉', '亥'];

export const pair = (a: string, b: string, list: [string, string, ...string[]][]) => list.find(([x, y]) => (x === a && y === b) || (x === b && y === a));

// 月令当令的五行。辰戌丑未月土旺。
function seasonWx(monthZhi: string): string {
  return WX[monthZhi];
}

const PILLAR_ROLE: Record<string, string> = { 年柱: '年柱（祖上、早年）', 月柱: '月柱（父母、事业环境）', 日柱: '日柱（自己和配偶）', 时柱: '时柱（子女、晚年）' };
const role = (s: Slot) => PILLAR_ROLE[s.label] ?? s.label;
const name = (s: Slot, kind: 'gan' | 'zhi') => `${s.label.replace('柱', '')}${kind === 'gan' ? '干' : '支'}${s.ch}`;

const xingSets: [string[], string, string][] = [
  [['寅', '巳', '申'], '寅巳申三刑', '叫无恩之刑。'],
  [['丑', '戌', '未'], '丑戌未三刑', '叫恃势之刑。'],
];

export function baziRelations(c: BaziChart): Relation[] {
  const out: Relation[] = [];
  const gans: Slot[] = c.pillars.map((p, i) => ({ key: `bz:${p.label}:gan`, label: p.label, ch: p.gan, idx: i }));
  const zhis: Slot[] = c.pillars.map((p, i) => ({ key: `bz:${p.label}:zhi`, label: p.label, ch: p.zhi, idx: i }));
  const month = c.pillars[1];
  const season = seasonWx(month.zhi);
  const dayGan = c.pillars[2].gan;

  // 天干五合
  for (let i = 0; i < gans.length; i++) {
    for (let j = i + 1; j < gans.length; j++) {
      const he = pair(gans[i].ch, gans[j].ch, GAN_HE);
      if (!he) continue;
      const [a, b] = [gans[i], gans[j]];
      const adjacent = j - i === 1;
      const hua = he[2];
      const rivals = gans.filter((g) => g !== a && g !== b && (g.ch === a.ch || g.ch === b.ch));
      const withDay = a.label === '日柱' || b.label === '日柱';
      let text = `${name(a, 'gan')}和${name(b, 'gan')}相合，化神为${hua}。`;
      if (!adjacent) text += '两字隔柱，论遥合。';
      else if (rivals.length) text += `盘中另有${rivals.map((r) => name(r, 'gan')).join('、')}，成争合或妒合。`;
      else if (withDay) text += season === hua ? `日主参与合，生在${month.zhi}月${hua}当令，有合化的条件，但日主合化要求最严，还要看全局是否顺化神，多数论合而不化。` : `日主参与合，${month.zhi}月${hua}不当令，合而不化。`;
      else if (season === hua) text += `生在${month.zhi}月，${hua}当令，合化可成，两字都转成${hua}来论。`;
      else text += `${month.zhi}月${hua}不当令，合而不化（合绊）。`;
      out.push({ title: `${a.ch}${b.ch}合${adjacent && season === hua && !rivals.length && !withDay ? `化${hua}` : ''}`, text, weight: adjacent ? (withDay ? 9 : 8) : 5, keys: [a.key, b.key] });
    }
  }

  // 天干相冲
  for (let i = 0; i < gans.length; i++) {
    for (let j = i + 1; j < gans.length; j++) {
      if (!pair(gans[i].ch, gans[j].ch, GAN_CHONG)) continue;
      const [a, b] = [gans[i], gans[j]];
      const adjacent = j - i === 1;
      out.push({
        title: `${a.ch}${b.ch}冲`,
        text: `${name(a, 'gan')}和${name(b, 'gan')}相冲（天干七杀相克），${adjacent ? '两字紧贴' : '两字隔柱'}，牵涉${role(a)}和${role(b)}。`,
        weight: adjacent ? 6 : 3,
        keys: [a.key, b.key],
      });
    }
  }

  // 地支六合、冲、害、破、暗合、刑（两两）
  for (let i = 0; i < zhis.length; i++) {
    for (let j = i + 1; j < zhis.length; j++) {
      const [a, b] = [zhis[i], zhis[j]];
      const adjacent = j - i === 1;
      const near = adjacent ? '' : '两字隔柱。';
      const he = pair(a.ch, b.ch, ZHI_HE);
      if (he) {
        out.push({
          title: `${a.ch}${b.ch}合`,
          text: `${name(a, 'zhi')}和${name(b, 'zhi')}六合${he[0] === '午' ? '（午未合，有说化火、有说化土）' : `，化神为${he[2]}`}。${near}牵涉${role(a)}和${role(b)}。${a.label === '日柱' || b.label === '日柱' ? '合到日支（配偶宫）。' : ''}`,
          weight: adjacent ? 7 : 4,
          keys: [a.key, b.key],
        });
      }
      if (pair(a.ch, b.ch, CHONG)) {
        const hitsDay = a.label === '日柱' || b.label === '日柱';
        const hitsMonth = a.label === '月柱' || b.label === '月柱';
        out.push({
          title: `${a.ch}${b.ch}冲`,
          text: `${name(a, 'zhi')}和${name(b, 'zhi')}相冲。${near}牵涉${role(a)}和${role(b)}。${hitsDay ? '冲到日支（配偶宫）。' : ''}${hitsMonth ? '冲到月令。' : ''}${'辰戌丑未'.includes(a.ch) ? '土与土相冲也叫冲开库门。' : ''}`,
          weight: adjacent ? (hitsDay || hitsMonth ? 9 : 7) : 5,
          keys: [a.key, b.key],
        });
      }
      if (pair(a.ch, b.ch, HAI)) {
        out.push({ title: `${a.ch}${b.ch}害`, text: `${name(a, 'zhi')}和${name(b, 'zhi')}相害（也叫六穿）。${near}牵涉${role(a)}和${role(b)}。`, weight: adjacent ? 5 : 3, keys: [a.key, b.key] });
      }
      if (pair(a.ch, b.ch, PO)) {
        out.push({ title: `${a.ch}${b.ch}破`, text: `${name(a, 'zhi')}和${name(b, 'zhi')}相破，破在六种关系里力量最小。`, weight: 2, keys: [a.key, b.key] });
      }
      if (pair(a.ch, b.ch, AN_HE)) {
        out.push({ title: `${a.ch}${b.ch}暗合`, text: `${name(a, 'zhi')}和${name(b, 'zhi')}藏干相合，叫暗合。`, weight: 3, keys: [a.key, b.key] });
      }
      if (a.ch + b.ch === '子卯' || a.ch + b.ch === '卯子') {
        out.push({ title: '子卯刑', text: `${name(a, 'zhi')}和${name(b, 'zhi')}相刑，叫无礼之刑。`, weight: adjacent ? 5 : 3, keys: [a.key, b.key] });
      }
      if (a.ch === b.ch && SELF_XING.includes(a.ch)) {
        out.push({ title: `${a.ch}${a.ch}自刑`, text: `${name(a, 'zhi')}和${name(b, 'zhi')}相同，${a.ch}属自刑。`, weight: 4, keys: [a.key, b.key] });
      }
    }
  }

  // 三刑（三字齐全才成，两字论半刑）
  for (const [set, title, body] of xingSets) {
    const hit = zhis.filter((z) => set.includes(z.ch));
    const kinds = new Set(hit.map((z) => z.ch));
    if (kinds.size === 3) out.push({ title, text: `${hit.map((z) => name(z, 'zhi')).join('、')}齐全，成${title}。${body}`, weight: 8, keys: hit.map((z) => z.key) });
    else if (kinds.size === 2) out.push({ title: `${[...kinds].join('')}相刑`, text: `${hit.map((z) => name(z, 'zhi')).join('、')}，${title}只到两字，论半刑；大运流年补齐第三字时成全刑。${body}`, weight: 4, keys: hit.map((z) => z.key) });
  }

  // 三合、半合、拱合，三会
  for (const [x, wang, mu, wx] of SAN_HE) {
    const hit = zhis.filter((z) => z.ch === x || z.ch === wang || z.ch === mu);
    const kinds = new Set(hit.map((z) => z.ch));
    if (kinds.size === 3) out.push({ title: `${x}${wang}${mu}三合${wx}局`, text: `${hit.map((z) => name(z, 'zhi')).join('、')}三合成${wx}局，${wx}的力量大增。`, weight: 9, keys: hit.map((z) => z.key) });
    else if (kinds.size === 2) {
      const hasWang = kinds.has(wang);
      out.push({
        title: hasWang ? `${[...kinds].join('')}半合${wx}` : `${[...kinds].join('')}拱${wx}`,
        text: hasWang
          ? `${hit.map((z) => name(z, 'zhi')).join('、')}半合${wx}局（含旺支${wang}），${wx}的力量有所增强，大运流年见${[x, mu].find((k) => !kinds.has(k))}时成全局。`
          : `${hit.map((z) => name(z, 'zhi')).join('、')}缺中间的旺支${wang}，叫拱合，虚拱一个${wang}。`,
        weight: hasWang ? 6 : 3,
        keys: hit.map((z) => z.key),
      });
    }
  }
  for (const [a, b, d, wx] of SAN_HUI) {
    const hit = zhis.filter((z) => z.ch === a || z.ch === b || z.ch === d);
    if (new Set(hit.map((z) => z.ch)).size === 3) out.push({ title: `${a}${b}${d}三会${wx}方`, text: `${hit.map((z) => name(z, 'zhi')).join('、')}三会${wx}方，力量比三合还大，一方之气汇聚，${wx}极旺。`, weight: 10, keys: hit.map((z) => z.key) });
  }

  // 日主通根、月令透干
  const dayWx = WX[dayGan];
  const roots = c.pillars.flatMap((p) => p.hidden.map((h, k) => ({ p, h, k })).filter(({ h }) => WX[h.gan] === dayWx));
  if (roots.length) {
    const lv = ['本气', '中气', '余气'];
    out.push({
      title: '日主通根',
      text: `日主${dayGan}${dayWx}在${roots.map(({ p, h, k }) => `${p.label.replace('柱', '支')}${p.zhi}（藏${h.gan}，${lv[Math.min(k, 2)]}）`).join('、')}有根。${roots.some(({ p, k }) => p.label === '月柱' && k === 0) ? '月令本气就是根。' : roots.some(({ k }) => k === 0) ? '有本气根。' : '只有中气余气的根。'}`,
      weight: 7,
      keys: ['bz:日柱:gan', ...new Set(roots.map(({ p }) => `bz:${p.label}:zhi`))],
    });
  } else {
    out.push({ title: '日主无根', text: `日主${dayGan}${dayWx}在四个地支里都没有同五行的藏干，叫无根，也有可能从格，要结合全局看。`, weight: 8, keys: ['bz:日柱:gan'] });
  }
  const st = riZhuStrength(c);
  out.push({ title: `日主${st.level}，用${st.yong.wx}`, text: st.text, weight: 10, keys: ['bz:日柱:gan'] });
  const th = tiaoHou(c);
  out.push({ title: `调候：取${th.gans.join('')}，${th.found.some((f) => f.gan === th.gans[0] && f.tou) ? '首选透出' : th.found.length ? '见到部分' : '盘中不见'}`, text: th.text, weight: 8, keys: ['bz:日柱:gan', 'bz:月柱:zhi'] });
  const ge = geJu(c);
  out.push({ title: `取格：${ge.verdict}`, text: ge.text, weight: 8, keys: ge.keys });

  // 空亡落在哪一柱
  const kong = [...c.kongWang];
  const inKong = zhis.filter((z) => kong.includes(z.ch) && z.label !== '日柱');
  for (const z of inKong) {
    const filled = zhis.some((o) => o !== z && pair(o.ch, z.ch, CHONG));
    out.push({ title: `${z.label}空亡`, text: `${name(z, 'zhi')}落在空亡（以日柱起旬，空亡为${c.kongWang}），牵涉${role(z)}。${filled ? '原局有冲，冲则填实。' : '逢冲、逢合或大运流年遇到同字时会被填实。'}`, weight: 5, keys: [z.key] });
  }

  // 当前大运、今年流年引动原局
  const moves: { label: string; key: string; gz: string; ss: string }[] = [];
  if (c.currentDaYun) moves.push({ label: '大运', key: 'bz:大运', gz: c.currentDaYun.ganZhi, ss: c.currentDaYun.shiShen });
  moves.push({ label: `${c.year}流年`, key: 'bz:流年', gz: c.liuNian.ganZhi, ss: c.liuNian.shiShen });
  for (const m of moves) out.push(...periodRelations(c, m));

  return out.sort((a, b) => b.weight - a.weight);
}

export interface Period2 {
  label: string; // 如「大运」「2026流年」「3月（惊蛰）」
  key: string;
  gz: string;
  ss: string;
}

// 某段运（大运、流年、流月）的干支引动原局：合冲、伏吟反吟、自刑、补成三刑三合。
export function periodRelations(c: BaziChart, m: Period2): Relation[] {
  const out: Relation[] = [];
  const gans: Slot[] = c.pillars.map((p, i) => ({ key: `bz:${p.label}:gan`, label: p.label, ch: p.gan, idx: i }));
  const zhis: Slot[] = c.pillars.map((p, i) => ({ key: `bz:${p.label}:zhi`, label: p.label, ch: p.zhi, idx: i }));
  const kong = [...c.kongWang];
  const [g, z] = [...m.gz];
  for (const s of gans) {
    const he = pair(g, s.ch, GAN_HE);
    if (he) out.push({ title: `${m.label}${g}合${name(s, 'gan')}`, text: `${m.label}${m.gz}的天干${g}（${m.ss}）合住${name(s, 'gan')}，牵涉${role(s)}。`, weight: s.label === '日柱' ? 7 : 5, keys: [m.key, s.key] });
    if (pair(g, s.ch, GAN_CHONG)) out.push({ title: `${m.label}${g}冲${name(s, 'gan')}`, text: `${m.label}${m.gz}的天干${g}冲${name(s, 'gan')}，牵涉${role(s)}。`, weight: 5, keys: [m.key, s.key] });
  }
  for (const s of zhis) {
    if (pair(z, s.ch, CHONG)) out.push({ title: `${m.label}${z}冲${name(s, 'zhi')}`, text: `${m.label}${m.gz}的地支${z}冲${name(s, 'zhi')}，牵涉${role(s)}${s.label === '日柱' ? '，是配偶宫' : s.label === '月柱' ? '，是月令' : ''}。${kong.includes(s.ch) ? '这一支原在空亡，被冲填实。' : ''}`, weight: s.label === '日柱' || s.label === '月柱' ? 8 : 6, keys: [m.key, s.key] });
    const he = pair(z, s.ch, ZHI_HE);
    if (he) out.push({ title: `${m.label}${z}合${name(s, 'zhi')}`, text: `${m.label}${m.gz}的地支${z}合${name(s, 'zhi')}，牵涉${role(s)}${s.label === '日柱' ? '，是配偶宫' : ''}。`, weight: s.label === '日柱' ? 6 : 4, keys: [m.key, s.key] });
  }
  // 伏吟（干支与原局某柱完全相同）、反吟（天克地冲）、自刑
  for (let i = 0; i < c.pillars.length; i++) {
    const p = c.pillars[i];
    if (p.gan + p.zhi === m.gz) out.push({ title: `${m.label}伏吟${p.label}`, text: `${m.label}${m.gz}和${p.label}一模一样，叫伏吟，牵涉${role(gans[i])}。`, weight: p.label === '日柱' ? 8 : 6, keys: [m.key, gans[i].key, zhis[i].key] });
    if (pair(g, p.gan, GAN_CHONG) && pair(z, p.zhi, CHONG)) out.push({ title: `${m.label}反吟${p.label}`, text: `${m.label}${m.gz}和${p.label}${p.gan}${p.zhi}天干相冲、地支也相冲，叫反吟（天克地冲），牵涉${role(gans[i])}。`, weight: p.label === '日柱' || p.label === '月柱' ? 9 : 7, keys: [m.key, gans[i].key, zhis[i].key] });
    if (z === p.zhi && SELF_XING.includes(z) && p.gan + p.zhi !== m.gz) out.push({ title: `${m.label}${z}${z}自刑`, text: `${m.label}的地支${z}和${name(zhis[i], 'zhi')}相同，${z}属自刑。`, weight: 4, keys: [m.key, zhis[i].key] });
  }
  // 大运流年补齐三刑
  for (const [set, title, body] of xingSets) {
    const have = new Set(zhis.map((s) => s.ch).filter((ch) => set.includes(ch)));
    if (have.size === 2 && set.includes(z) && !have.has(z)) out.push({ title: `${m.label}补成${title}`, text: `原局有${[...have].join('')}，${m.label}${m.gz}带来${z}，${title}在这段时间成形。${body}`, weight: 7, keys: [m.key, ...zhis.filter((s) => have.has(s.ch)).map((s) => s.key)] });
  }
  // 大运流年补齐三合三会
  for (const [x, w, mu, wx] of SAN_HE) {
    const have = new Set(zhis.map((s) => s.ch).filter((ch) => ch === x || ch === w || ch === mu));
    if (have.size === 2 && [x, w, mu].includes(z) && !have.has(z)) out.push({ title: `${m.label}补成${x}${w}${mu}${wx}局`, text: `原局有${[...have].join('')}，${m.label}${m.gz}带来${z}，三合${wx}局在这段时间成形。`, weight: 7, keys: [m.key, ...zhis.filter((s) => have.has(s.ch)).map((s) => s.key)] });
  }
  return out.sort((a, b) => b.weight - a.weight);
}

export interface GeJu {
  main: string; // 如「正印格」
  verdict: string; // 标题里显示的格名
  sure: boolean; // 本气透出才算取格最确定
  text: string;
  keys: string[];
}

const LV = ['本气', '中气', '余气'];
const ZA_QI = '辰戌丑未';
const YANG_GAN = '甲丙戊庚壬';

// 取格：依《子平真诠》，月令本气透出取本气；本气不透而中气余气透出，取透出者（杂气月尤其如此）；
// 都不透按本气论。本气是比劫论建禄、月劫（阳干逢子午卯酉为阳刃），比劫透出不取格。
export function geJu(c: BaziChart): GeJu {
  const month = c.pillars[1];
  const dayGan = c.pillars[2].gan;
  const others = c.pillars.filter((p) => p.label !== '日柱');
  const stems = others.map((p) => ({ gan: p.gan, key: `bz:${p.label}:gan` }));
  const tags = others.map((p) => p.ganShiShen);
  const ben = month.hidden[0];
  const zaQi = ZA_QI.includes(month.zhi);
  const tou = month.hidden.map((h, k) => ({ ...h, k })).filter((h) => stems.some((s) => s.gan === h.gan));
  const keysOf = (gans: string[]) => ['bz:月柱:zhi', ...stems.filter((s) => gans.includes(s.gan)).map((s) => s.key)];
  const head = `月令${month.zhi}藏${month.hidden.map((h, k) => `${h.gan}（${LV[k] ?? '余气'}，${h.shiShen}）`).join('、')}，${tou.length ? `天干透出${tou.map((h) => h.gan).join('、')}` : '藏干都没有透出'}。`;
  // 取格之干在地支有没有根（同五行的藏干）
  const rootOf = (gan: string) => c.pillars.filter((p) => p.label !== '月柱' && p.hidden.some((h) => WX[h.gan] === WX[gan])).map((p) => `${p.label.replace('柱', '支')}${p.zhi}`);

  if (ben.shiShen === '比肩' || ben.shiShen === '劫财') {
    const name = ben.shiShen === '比肩' ? '建禄格' : YANG_GAN.includes(dayGan) && '子午卯酉'.includes(month.zhi) ? '阳刃格' : '月劫格';
    const other = tou.find((h) => h.shiShen !== '比肩' && h.shiShen !== '劫财') ?? others.map((p) => ({ gan: p.gan, shiShen: p.ganShiShen })).find((x) => !['比肩', '劫财'].includes(x.shiShen));
    return {
      main: name,
      verdict: other ? `用神看透出的${other.gan}（${other.shiShen}）` : '天干没有财官食伤',
      sure: true,
      text: `${head}月令本气是${ben.shiShen}，和日主同气，论${name}。这类格日主有根，不以比劫为用，要另找天干的财、官、食伤作用神${other ? `，这里取${other.gan}（${other.shiShen}）` : '，这张盘天干没有可用的'}。`,
      keys: keysOf(tou.map((h) => h.gan)),
    };
  }
  const usable = tou.filter((h) => h.shiShen !== '比肩' && h.shiShen !== '劫财');
  const pick = usable.find((h) => h.k === 0) ?? usable[0];
  const geGan = pick?.gan ?? ben.gan;
  const geName = `${pick?.shiShen ?? ben.shiShen}格`;
  const roots = rootOf(geGan);
  const rootText = pick && pick.k > 0 ? `${geGan}在月令是${LV[pick.k]}，${roots.length ? `另在${roots.join('、')}有根` : '别处无根'}。` : '';
  const why = !pick
    ? `没有可取格的藏干透出${tou.length ? '（透出的只有比劫，不取格）' : ''}，按月令本气论${geName}。`
    : pick.k === 0
      ? `月令本气${ben.gan}透出，取${geName}，这是取格最确定的一种。`
      : `本气${ben.gan}不透，${LV[pick.k]}${pick.gan}透出。依《子平真诠》，月令本气不透而中气余气透出，取透出者为格${zaQi ? `，${month.zhi}月是杂气月，正是「杂气透干取之」的情形` : ''}，所以取${geName}。${rootText}`;
  const verdict = geName;
  return {
    main: geName,
    verdict,
    sure: Boolean(pick && pick.k === 0),
    text: `${head}${why}`,
    keys: keysOf(pick ? [pick.gan] : []),
  };
}
