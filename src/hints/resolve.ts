import { DI_SHI, FACTS, GAN, PILLAR, SHI_SHEN, WU_XING, ZHI } from './bazi';
import { HOUSES, PLANETS, PLANET_SHORT, SIGNS, TERMS } from './vedic';
import { ADJ, BRIGHTNESS, GROUPS, horoStar, MAJOR, MINOR, MUTAGEN, PALACES, SCOPES } from './ziwei';

export interface Hint {
  title: string;
  lines: string[];
}

// 盘上可点的元素带 data-hint="类别|字|位置"，这里按类别查解释。
export function lookup(spec: string): Hint | null {
  const [kind, term = '', at = ''] = spec.split('|');
  const atPillar = at && PILLAR[at] ? [PILLAR[at]] : [];
  switch (kind) {
    case 'bz-ss':
      return SHI_SHEN[term] ? { title: term, lines: [SHI_SHEN[term], ...atPillar] } : null;
    case 'bz-gan': {
      const [gan, ss] = [term, at.split('/')[1]];
      const pillar = at.split('/')[0];
      return GAN[gan]
        ? {
            title: ss ? `${gan} · ${ss}` : pillar === '日柱' ? `${gan} · 日主` : gan,
            lines: [GAN[gan], ...(ss && SHI_SHEN[ss] ? [`对日主来说是${ss}：${SHI_SHEN[ss]}`] : pillar === '日柱' ? [SHI_SHEN.日主] : []), ...(PILLAR[pillar] ? [PILLAR[pillar]] : [])],
          }
        : null;
    }
    case 'bz-zhi':
      return ZHI[term] ? { title: term, lines: [ZHI[term], ...(at === '日柱' ? ['日柱的地支是配偶宫，看婚姻感情。'] : atPillar)] } : null;
    case 'bz-dishi':
      return DI_SHI[term] ? { title: `星运 · ${term}`, lines: [DI_SHI[term], FACTS.星运] } : null;
    case 'bz-nayin':
      return { title: `纳音 · ${term}`, lines: [FACTS.纳音] };
    case 'bz-fact':
      return FACTS[term] ? { title: term, lines: [FACTS[term]] } : PILLAR[term] ? { title: term, lines: [PILLAR[term]] } : null;
    case 'bz-wx':
      return WU_XING[term] ? { title: `五行 · ${term}`, lines: [WU_XING[term], FACTS.五行] } : null;
    case 'bz-dayun':
      return { title: `大运 · ${term}`, lines: [FACTS.大运, ...(SHI_SHEN[at] ? [`这步运天干对日主是${at}：${SHI_SHEN[at]}`] : [])] };

    case 'vd-planet': {
      const name = PLANETS[term] ? term : PLANET_SHORT[term];
      if (!name) return null;
      const [sign, house] = at.split('/');
      const lines = [PLANETS[name]];
      if (sign && SIGNS[sign]) lines.push(`落在${sign}：${SIGNS[sign]}`);
      if (house && HOUSES[Number(house)]) lines.push(`在${HOUSES[Number(house)]}`);
      return { title: name, lines };
    }
    case 'vd-sign': {
      if (!SIGNS[term]) return null;
      const lines = [SIGNS[term]];
      if (at && HOUSES[Number(at)]) lines.push(`这张盘里它是${HOUSES[Number(at)]}`);
      return { title: term, lines };
    }
    case 'vd-term':
      return TERMS[term] ? { title: term === 'R' ? '逆行' : term === '升' ? '上升' : term, lines: [TERMS[term]] } : null;
    case 'vd-dasha': {
      const name = PLANETS[term] ? term : PLANET_SHORT[term];
      return name ? { title: `${name}大运`, lines: [TERMS.大运, `${name}：${PLANETS[name]}`] } : null;
    }
  }
  return null;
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
    return BRIGHTNESS[t] ? { title: `亮度 · ${t}`, lines: [BRIGHTNESS[t], '亮度是星在这个宫位的状态，从强到弱：庙、旺、得、利、平、不、陷。'] } : null;
  }
  const star = target.closest('.iztro-star');
  if (star) {
    const name = star.querySelector('.star-with-mutagen')?.textContent?.trim() ?? star.textContent?.trim() ?? '';
    const text = MAJOR[name] ?? MINOR[name] ?? ADJ[name];
    if (text) return { title: name, lines: [text, ...where] };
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
    if (t.includes('身宫')) return { title: `${palaceKey(palaceName)} · 身宫`, lines: [inPalace ?? '', PALACES.身宫].filter(Boolean) };
    return inPalace ? { title: palaceKey(palaceName), lines: [inPalace] } : null;
  }
  const decadal = target.closest('.iztro-palace-scope-decadal');
  if (decadal) {
    const [a, b] = (decadal.textContent ?? '').split('-').map((x) => x.trim());
    return { title: `大限 ${a}–${b} 岁`, lines: [`虚岁 ${a} 到 ${b} 岁这十年的大限走${palaceKey(palaceName)}，这十年把它当命宫来看。`, SCOPES.大限] };
  }
  const age = target.closest('.iztro-palace-scope-age');
  if (age) return { title: '小限岁数', lines: [`虚岁 ${age.textContent?.trim().split(/\s+/).join('、')} 岁那一年，小限走到${palaceKey(palaceName)}。`, SCOPES.小限] };
  // 宫格下面一行的小字：长生十二神和三组神煞。
  const t = target.textContent?.trim() ?? '';
  if (target.children.length === 0 && t.length <= 3) {
    if (DI_SHI[t]) return { title: `长生十二神 · ${t}`, lines: [DI_SHI[t], '紫微盘里的长生十二神，看这个宫的气势起落，作参考。'] };
    const g = GROUPS.find((x) => x.names.includes(t));
    if (g) return { title: `${g.title} · ${t}`, lines: [g.body] };
    if (ADJ[t]) return { title: t, lines: [ADJ[t]] };
  }
  return null;
}
