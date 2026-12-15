import type { Relation } from '../bazi/relations';
import { SHENSHA_NOTE, shenShaText } from '../bazi/shensha';
import { DI_SHI, FACTS, GAN, PILLAR, SHI_SHEN, WU_XING, ZHI } from './bazi';
import { HOUSES, PLANETS, PLANET_SHORT, SIGNS, TERMS } from './vedic';
import { NAYIN } from './nayin';
import { planetInHouse } from './vedic-house';
import { starInPalace } from './ziwei-palace';
import { ADJ, BRIGHTNESS, comboOf, GROUPS, horoStar, MAJOR, MINOR, MUTAGEN, PALACES, SCOPES } from './ziwei';

export interface Hint {
  title: string;
  lines: string[];
  keys?: string[]; // 这个字在关系表里的标识，用来找「牵连」
  related?: Relation[];
}

// 把和这个字有关的关系挂到卡片上。
export function withRelated(h: Hint | null, rels: Relation[]): Hint | null {
  if (!h?.keys?.length) return h;
  return { ...h, related: rels.filter((r) => r.keys.some((k) => h.keys!.includes(k))) };
}

// 四柱的牵连按柱和干支记，大运、流年整柱记一个。
const bzKey = (at: string, part: 'gan' | 'zhi') => (at === '大运' || at === '流年' ? `bz:${at}` : `bz:${at}:${part}`);

// 盘上可点的元素带 data-hint="类别|字|位置"，这里按类别查解释。
export function lookup(spec: string): Hint | null {
  const [kind, term = '', at = '', flag = ''] = spec.split('|');
  const atPillar = at && PILLAR[at] ? [PILLAR[at]] : [];
  switch (kind) {
    case 'bz-ss':
      return SHI_SHEN[term] ? { title: term, lines: [SHI_SHEN[term], ...atPillar], keys: [bzKey(at, 'gan')] } : null;
    case 'bz-hid':
      return lookup(spec.replace(/^bz-hid/, 'bz-gan') + '|hid');
    case 'bz-gan': {
      const [gan, ss] = [term, at.split('/')[1]];
      const pillar = at.split('/')[0];
      return GAN[gan]
        ? {
            title: ss ? `${gan} · ${ss}` : pillar === '日柱' ? `${gan} · 日主` : gan,
            lines: [GAN[gan], ...(ss && SHI_SHEN[ss] ? [`对日主来说是${ss}：${SHI_SHEN[ss]}`] : pillar === '日柱' ? [SHI_SHEN.日主] : []), ...(PILLAR[pillar] ? [PILLAR[pillar]] : [])],
            keys: flag === 'hid' ? [] : [bzKey(pillar, 'gan')],
          }
        : null;
    }
    case 'bz-zhi':
      return ZHI[term] ? { title: term, lines: [ZHI[term], ...(at === '日柱' ? ['日柱的地支是配偶宫，看婚姻感情。'] : atPillar)], keys: [bzKey(at, 'zhi')] } : null;
    case 'bz-dishi':
      return DI_SHI[term] ? { title: `星运 · ${term}`, lines: [DI_SHI[term]] } : null;
    case 'bz-fact':
      return FACTS[term] ? { title: term, lines: [FACTS[term]], keys: term === '日主' ? ['bz:日柱:gan'] : [] } : PILLAR[term] ? { title: term, lines: [PILLAR[term]] } : null;
    case 'bz-nayin':
      return NAYIN[term] ? { title: `纳音 · ${term}`, lines: [NAYIN[term], '纳音是把六十甲子两两一组配上五行和物象，共三十种，古法用年柱纳音看一个人的「本命」五行。'] } : null;
    case 'bz-wx':
      return WU_XING[term] ? { title: `五行 · ${term}`, lines: [WU_XING[term]] } : null;
    case 'bz-sha': {
      const t = shenShaText(term);
      return t ? { title: term, lines: [t, `见于${at}。`, SHENSHA_NOTE] } : null;
    }
    case 'bz-yue':
      // bz-yue|干支|十神|节气
      return SHI_SHEN[at] ? { title: `${flag}起 · ${term}`, lines: [`这个月的天干对日主是${at}：${SHI_SHEN[at]}`], keys: [`bz:流月:${term}`] } : null;
    case 'bz-dayun':
      return SHI_SHEN[at] ? { title: `大运 · ${term}`, lines: [`这步运天干对日主是${at}：${SHI_SHEN[at]}`], keys: flag === 'now' ? ['bz:大运'] : [] } : null;

    case 'vd-planet': {
      const name = PLANETS[term] ? term : PLANET_SHORT[term];
      if (!name) return null;
      const [sign, house] = at.split('/');
      const lines = [PLANETS[name]];
      if (sign && SIGNS[sign]) lines.push(`落在${sign}：${SIGNS[sign]}`);
      if (house && HOUSES[Number(house)]) lines.push(`在${HOUSES[Number(house)]}`);
      const inHouse = house ? planetInHouse(name, Number(house)) : undefined;
      if (inHouse) lines.push(`${name}落第${house}宫：${inHouse}`);
      return { title: name, lines, keys: [`vd:planet:${name}`] };
    }
    case 'vd-sign': {
      if (!SIGNS[term]) return null;
      const lines = [SIGNS[term]];
      if (at && HOUSES[Number(at)]) lines.push(`这张盘里它是${HOUSES[Number(at)]}`);
      return { title: term, lines, keys: at ? [`vd:house:${at}`] : [] };
    }
    case 'vd-term':
      return TERMS[term] ? { title: term === 'R' ? '逆行' : term === '升' ? '上升' : term, lines: [TERMS[term]] } : null;
    case 'vd-dasha': {
      const name = PLANETS[term] ? term : PLANET_SHORT[term];
      return name ? { title: `${name}大运`, lines: [PLANETS[name]], keys: [`vd:planet:${name}`] } : null;
    }
  }
  return null;
}

// 自排的紫微盘用：点一颗星，或点一整宫。mates 是同宫的主星名。
export function ziweiStarHint(name: string, palace: string, mates: string[]): Hint {
  const where = PALACES[palace] ? [`在${palaceKey(palace)}：${PALACES[palace]}`] : [];
  const text = MAJOR[name] ?? MINOR[name] ?? ADJ[name] ?? '杂曜，影响较小，看盘以主星为主。';
  const mate = MAJOR[name] ? mates.find((m) => m !== name) : undefined;
  const combo = mate ? comboOf(name, mate) : undefined;
  const sp = starInPalace(name, palace);
  return { title: name, lines: [text, ...(sp ? [`${name}在${palaceKey(palace)}：${sp}`] : []), ...(combo ? [`和${mate}同宫：${combo}`] : []), ...where], keys: [`zw:star:${name}`] };
}
export function ziweiPalaceHint(palace: string, isBody: boolean, details: string[]): Hint {
  return {
    title: `${palaceKey(palace)}${isBody ? ' · 身宫' : ''}`,
    lines: [PALACES[palace] ?? '', ...(isBody ? [PALACES.身宫] : []), ...details].filter(Boolean),
    keys: [`zw:palace:${palace}`],
  };
}

const palaceKey = (name: string) => (name.endsWith('宫') ? name : `${name}宫`);
const PALACE_NAMES = Object.keys(PALACES).filter((n) => n !== '身宫');

// 紫微盘是现成组件，没法加 data-hint，按它的类名和文字认出点的是什么。
export function ziweiLookup(target: HTMLElement): Hint | null {
  const palace = target.closest('.iztro-palace');
  // 宫名元素里本宫名在前，后面可能跟着太极点、运限重排后的宫名和「·身宫」，只取开头的本宫名。
  const rawName = palace?.querySelector('.iztro-palace-name')?.textContent ?? '';
  const palaceName = PALACE_NAMES.find((n) => rawName.startsWith(n)) ?? '';
  const inPalace = PALACES[palaceName];
  const where = inPalace ? [`在${palaceKey(palaceName)}：${inPalace}`] : [];

  const mut = target.closest('.iztro-star-mutagen');
  if (mut) {
    const t = mut.textContent?.trim() ?? '';
    return MUTAGEN[t] ? { title: `化${t}`, lines: [MUTAGEN[t]] } : null;
  }
  const bright = target.closest('.iztro-star-brightness');
  if (bright) {
    const t = bright.textContent?.trim() ?? '';
    return BRIGHTNESS[t] ? { title: `亮度 · ${t}`, lines: [BRIGHTNESS[t]] } : null;
  }
  const star = target.closest('.iztro-star');
  if (star) {
    const name = star.querySelector('.star-with-mutagen')?.textContent?.trim() ?? star.textContent?.trim() ?? '';
    const text = MAJOR[name] ?? MINOR[name] ?? ADJ[name];
    if (text) {
      // 双星同宫时加上组合的意思
      const majors = [...(palace?.querySelectorAll('.iztro-star-major .star-with-mutagen') ?? [])].map((e) => e.textContent?.trim() ?? '');
      const mate = MAJOR[name] ? majors.find((m) => m && m !== name) : undefined;
      const combo = mate ? comboOf(name, mate) : undefined;
      const sp = starInPalace(name, palaceName);
      return { title: name, lines: [text, ...(sp ? [`${name}在${palaceKey(palaceName)}：${sp}`] : []), ...(combo ? [`和${mate}同宫：${combo}`] : []), ...where], keys: [`zw:star:${name}`] };
    }
    const horo = horoStar(name);
    if (horo) return { title: horo.title, lines: [horo.body] };
    return name ? { title: name, lines: ['杂曜，影响较小，看盘以主星为主。', ...where] } : null;
  }
  const scope = target.closest('.iztro-palace-fate span, .iztro-palace-scope-decadal');
  if (scope) {
    const label = scope.textContent?.replace(/[·\s].*$/, '').trim() ?? '';
    if (SCOPES[label]) return { title: label, lines: [SCOPES[label]] };
  }
  const name = target.closest('.iztro-palace-name');
  if (name) {
    const t = name.textContent?.trim() ?? '';
    const keys = [`zw:palace:${palaceName}`];
    if (t.includes('身宫')) return { title: `${palaceKey(palaceName)} · 身宫`, lines: [inPalace ?? '', PALACES.身宫].filter(Boolean), keys };
    return inPalace ? { title: palaceKey(palaceName), lines: [inPalace], keys } : null;
  }
  const decadal = target.closest('.iztro-palace-scope-decadal');
  if (decadal) {
    const [a, b] = (decadal.textContent ?? '').split('-').map((x) => x.trim());
    return { title: `大限 ${a}–${b} 岁`, lines: [`虚岁 ${a} 到 ${b} 岁这十年的大限走${palaceKey(palaceName)}，这十年把它当命宫来看。`] };
  }
  const age = target.closest('.iztro-palace-scope-age');
  if (age) return { title: '小限岁数', lines: [`虚岁 ${age.textContent?.trim().split(/\s+/).join('、')} 岁那一年，小限走到${palaceKey(palaceName)}。`] };
  // 宫格下面一行的小字：长生十二神和三组神煞。
  const t = target.textContent?.trim() ?? '';
  if (target.children.length === 0 && t.length <= 3) {
    if (DI_SHI[t]) return { title: `长生十二神 · ${t}`, lines: [DI_SHI[t]] };
    const g = GROUPS.find((x) => x.names.includes(t));
    if (g) return { title: `${g.title} · ${t}`, lines: [g.body] };
    if (ADJ[t]) return { title: t, lines: [ADJ[t]] };
  }
  return null;
}
