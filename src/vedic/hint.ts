import type { Hint } from '../hints/resolve';
import { panchang, PANCHANG_NOTE } from './panchang';
import { D9, DASHA, HOUSES, NAK_INFO, PLANETS } from '../hints/vedic';
import { DASHA_ORDER, dignity, NAKSHATRAS, PLANET_NAMES, saturnFromMoon, SIGNS, signLord, subPeriods, ymd, type Dasha, type PlanetId, type VedicChart } from './chart';

// 吠陀盘上要结合这张盘才能解释的字：星宿、D9、大运小运、慢星行运。
// data-hint 格式：vd-nak|星宿序号|足|谁、vd-d9|星、vd-md|大运序号、vd-ad|大运序号|小运序号、vd-tr|星|段序号。

const N = (id: PlanetId) => PLANET_NAMES[id];
const dist = (from: number, to: number) => ((to - from + 12) % 12) + 1;
const shortHouse = (h: number) => HOUSES[h].replace(/：.*/, '');
const houseTopic = (h: number) => HOUSES[h].replace(/^.*?：/, '').replace(/。$/, '');

function ruled(c: VedicChart, id: PlanetId): number[] {
  return [...Array(12)].map((_, i) => i + 1).filter((h) => signLord((c.baseSign + h - 1) % 12) === id);
}

// 一颗星在这张盘里的位置：落哪宫、主哪几宫、状态。
function inChart(c: VedicChart, id: PlanetId): string {
  const p = c.planets.find((x) => x.id === id)!;
  const hs = ruled(c, id);
  const lord = signLord(p.sign);
  const rule = hs.length ? `主管第${hs.join('、')}宫` : `影子星不主管宫位，借所在星座的主星${N(lord)}行事（${N(lord)}主第${ruled(c, lord).join('、')}宫）`;
  return `${N(id)}在这张盘里落${SIGNS[p.sign]}、第${p.house}宫${p.dignity ? `，${p.dignity}` : ''}${p.retro && id !== 'rahu' && id !== 'ketu' ? '，逆行' : ''}；${rule}。`;
}

const span = (d: Dasha, tz: string) => `${ymd(d.start, tz)} 至 ${ymd(d.end, tz)}`;
const age = (c: VedicChart, d: Date) => Math.max(0, Number(ymd(d, c.tz).slice(0, 4)) - c.birthYear);

export function vedicLookup(c: VedicChart, spec: string): Hint | null {
  const [kind, a = '', b = '', who = ''] = spec.split('|');
  switch (kind) {
    case 'vd-nak': {
      const i = Number(a);
      const info = NAK_INFO[i];
      if (!info) return null;
      const [sa, zh] = NAKSHATRAS[i];
      const lord = DASHA_ORDER[i % 9];
      const pada = Number(b);
      // 每一足对应一个九分盘星座：从白羊开始，每 1/4 宿进一个星座
      const padaSign = (i * 4 + pada - 1) % 12;
      return {
        title: `${zh}宿 · ${sa}`,
        lines: [
          `第${i + 1}宿，横跨${SIGNS[Math.floor((i * 4) / 9)]}${Math.floor((i * 4) / 9) !== Math.floor((i * 4 + 3) / 9) ? `到${SIGNS[Math.floor((i * 4 + 3) / 9)]}` : ''}。主星${N(lord)}，守护神${info.deity}，象征${info.symbol}。`,
          info.text,
          ...(pada ? [`${who ? `${who}在` : ''}第${pada}足，对应九分盘的${SIGNS[padaSign]}。`] : []),
          ...(who === '月亮' ? ['月亮所在星宿的主星决定出生时走哪颗星的大运。'] : []),
        ],
        keys: who && who !== '上升' ? [`vd:planet:${who}`] : [],
      };
    }
    case 'vd-d9': {
      const p = c.planets.find((x) => x.id === a);
      if (!p) return null;
      const d9 = dignity(p.id, p.navamsa);
      return {
        title: `${N(p.id)} · D9 ${SIGNS[p.navamsa]}`,
        lines: [
          D9,
          `${N(p.id)}在本命盘落${SIGNS[p.sign]}${p.dignity ? `（${p.dignity}）` : ''}，在九分盘落${SIGNS[p.navamsa]}${d9 ? `（${d9}）` : ''}。${p.sign === p.navamsa ? '两盘同一个星座，叫 Vargottama。' : ''}`,
        ],
        keys: [`vd:planet:${N(p.id)}`],
      };
    }
    case 'vd-md': {
      const d = c.mahadashas[Number(a)];
      if (!d) return null;
      const ads = subPeriods(d);
      return {
        title: `${N(d.lord)}大运 · ${age(c, d.start)}–${age(c, d.end)}岁`,
        lines: [
          `${span(d, c.tz)}。`,
          inChart(c, d.lord),
          PLANETS[N(d.lord)],
          `里面的小运：${ads.map((x) => `${N(x.lord)} ${ymd(x.start, c.tz).slice(0, 7)}`).join('，')}。`,
          DASHA,
        ],
        keys: [`vd:planet:${N(d.lord)}`],
      };
    }
    case 'vd-ad': {
      const md = c.mahadashas[Number(a)];
      const ad = md ? subPeriods(md)[Number(b)] : undefined;
      if (!md || !ad) return null;
      const pm = c.planets.find((x) => x.id === md.lord)!;
      const pa = c.planets.find((x) => x.id === ad.lord)!;
      const rel = dist(pm.sign, pa.sign);
      return {
        title: `${N(md.lord)}大运 · ${N(ad.lord)}小运`,
        lines: [
          `${span(ad, c.tz)}。`,
          inChart(c, ad.lord),
          md.lord === ad.lord
            ? '大运主星自己的小运。'
            : `${N(ad.lord)}在${N(md.lord)}起算的第${rel}宫。`,
        ],
        keys: [`vd:planet:${N(ad.lord)}`],
      };
    }
    case 'vd-pc': {
      const it = panchang(c).find((x) => x.label === a);
      return it ? { title: `${it.label} · ${it.value}`, lines: [it.text, PANCHANG_NOTE] } : null;
    }
    case 'vd-tr': {
      const id = a as 'jupiter' | 'saturn' | 'rahu' | 'ketu';
      const s = c.transits[id]?.[Number(b)];
      if (!s) return null;
      const sat = id === 'saturn' ? saturnFromMoon(s.fromMoon) : null;
      const here = c.planets.filter((p) => p.sign === s.sign).map((p) => N(p.id));
      return {
        title: `${N(id)}行经${SIGNS[s.sign]}`,
        lines: [
          `${ymd(s.from, c.tz)} 至 ${ymd(s.to, c.tz)}。`,
          ...(s.fromLagna ? [`从上升数是${shortHouse(s.fromLagna)}：${houseTopic(s.fromLagna)}。`] : []),
          `从月亮数是${shortHouse(s.fromMoon)}：${houseTopic(s.fromMoon)}。吠陀看行运常两头都看，从月亮数更贴近心里的感受。`,
          ...(here.length ? [`这个星座里有本命${here.join('、')}，${N(id)}经过时会牵动${here.length > 1 ? "它们" : "它"}。`] : []),
          ...(sat ? [`从月亮数属于${sat}。`] : []),
          PLANETS[N(id)],
        ],
        keys: [`vd:planet:${N(id)}`],
      };
    }
  }
  return null;
}
