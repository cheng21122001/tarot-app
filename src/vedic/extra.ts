import type { Relation } from '../bazi/relations';
import { NAK_INFO } from '../hints/vedic';
import { dignity, NAKSHATRAS, PLANET_NAMES, saturnFromMoon, SIGNS, signLord, type PlanetId, type VedicChart } from './chart';

// 吠陀进阶：九分盘（D9）、土星七年半、月亮星宿、灵魂星。只讲位置和名目，不判断吉凶。

export function vedicExtra(c: VedicChart): Relation[] {
  const out: Relation[] = [];
  const real = c.planets.filter((p) => p.id !== 'rahu' && p.id !== 'ketu');
  const pk = (id: PlanetId) => `vd:planet:${PLANET_NAMES[id]}`;

  // 九分盘
  for (const p of c.planets) {
    if (p.sign === p.navamsa) out.push({ title: `${PLANET_NAMES[p.id]}同宫（Vargottama）`, text: `${PLANET_NAMES[p.id]}在本命盘和九分盘（D9）都在${SIGNS[p.sign]}，叫 Vargottama。`, weight: 7, keys: [pk(p.id)] });
  }
  for (const p of real) {
    const d9 = dignity(p.id, p.navamsa);
    if (!d9) continue;
        out.push({ title: `${PLANET_NAMES[p.id]} D9${d9}`, text: `${PLANET_NAMES[p.id]}在九分盘落${SIGNS[p.navamsa]}，${d9}${p.dignity ? `（本命盘${p.dignity}）` : ''}。九分盘看一颗星的内在品质，也是看婚姻的主要分盘。`, weight: 6, keys: [pk(p.id)] });
  }
  if (c.lagna) {
    const seventh = signLord((c.lagna.sign + 6) % 12);
    const s = c.planets.find((x) => x.id === seventh)!;
    out.push({ title: `第7宫主${PLANET_NAMES[seventh]}在 D9 落${SIGNS[s.navamsa]}`, text: `看婚姻时把第7宫主放到九分盘里看：${PLANET_NAMES[seventh]}在 D9 的${SIGNS[s.navamsa]}${dignity(seventh, s.navamsa) ? `，${dignity(seventh, s.navamsa)}` : ''}。`, weight: 5, keys: [pk(seventh)] });
  }

  // 土星七年半：按所选年份的参考日期
  const sat = c.transits.saturn.find((t) => c.refDate >= t.from && c.refDate < t.to) ?? c.transits.saturn[0];
  if (sat) {
    const st = saturnFromMoon(sat.fromMoon);
    out.push({
      title: st ? `${c.year} 年土星：${st.replace(/（.*）/, '')}` : `${c.year} 年土星在月亮第${sat.fromMoon}宫`,
      text: `${c.year} 年土星行经${SIGNS[sat.sign]}，在本命月亮起算的第${sat.fromMoon}宫。${st ? `属于${st}。` : '不在七年半和第4、8宫。'}`,
      weight: st ? 9 : 4,
      keys: [pk('saturn'), pk('moon')],
    });
  }

  // 月亮星宿
  const nak = c.moon.nak;
  out.push({ title: `月亮星宿：${NAKSHATRAS[nak][1]}宿（${NAKSHATRAS[nak][0]}）`, text: `月亮落在第${nak + 1}宿 ${NAKSHATRAS[nak][0]}（对应二十八宿的${NAKSHATRAS[nak][1]}宿）第${c.moon.pada}足。${NAK_INFO[nak].text}吠陀占星里月亮星宿最能反映一个人的心性，大运也从它起算。`, weight: 8, keys: [pk('moon')] });

  // 耆米尼的灵魂星和配偶星：七颗实星按星座内度数排
  const byDeg = [...real].sort((a, b) => b.deg - a.deg);
  const ak = byDeg[0];
  const dk = byDeg[byDeg.length - 1];
  out.push({ title: `灵魂星（Atmakaraka）：${PLANET_NAMES[ak.id]}`, text: `七颗实星里${PLANET_NAMES[ak.id]}在自己星座里的度数最高（${SIGNS[ak.sign]} ${Math.floor(ak.deg)}°），是灵魂星，代表这辈子最在意、最要修的功课。它在 D9 落${SIGNS[ak.navamsa]}，这个星座叫 Karakamsa，看人生志向。`, weight: 7, keys: [pk(ak.id)] });
  out.push({ title: `配偶星（Darakaraka）：${PLANET_NAMES[dk.id]}`, text: `度数最低的${PLANET_NAMES[dk.id]}（${SIGNS[dk.sign]} ${Math.floor(dk.deg)}°）是配偶星，伴侣身上常带有${PLANET_NAMES[dk.id]}的特质。`, weight: 5, keys: [pk(dk.id)] });

  return out;
}
