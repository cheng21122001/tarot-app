import type { Relation } from '../bazi/relations';
import { dignity, NAKSHATRAS, PLANET_NAMES, saturnFromMoon, SIGNS, signLord, type PlanetId, type VedicChart } from './chart';

// 吠陀进阶：功能吉凶星、九分盘（D9）、土星七年半、月亮星宿。

const NATURAL_BENEFIC: PlanetId[] = ['jupiter', 'venus', 'mercury', 'moon'];

export interface Role {
  role: '大吉' | '吉' | '中性' | '凶';
  why: string;
}

// 按宫主身份判断这张盘里的功能吉凶：主三方宫（5、9，含 1）为吉，主难宫（6、8、12）为凶，
// 自然吉星主角宫会失去吉性（角宫主过失），同时主角宫和三方宫是 Yogakaraka。罗计看所在星座的主星。
export function functionalRole(c: VedicChart, id: PlanetId): Role {
  if (id === 'rahu' || id === 'ketu') {
    const p = c.planets.find((x) => x.id === id)!;
    const lord = signLord(p.sign);
    return { ...functionalRole(c, lord), why: `影子星，跟随所在星座的主星${PLANET_NAMES[lord]}` };
  }
  const houses = [...Array(12)].map((_, i) => i + 1).filter((h) => signLord((c.baseSign + h - 1) % 12) === id);
  const tri = houses.filter((h) => [1, 5, 9].includes(h));
  const ken = houses.filter((h) => [4, 7, 10].includes(h));
  const dus = houses.filter((h) => [6, 8, 12].includes(h) && !(h === 8 && (id === 'sun' || id === 'moon')));
  const hs = `主第${houses.join('、')}宫`;
  if (tri.some((h) => h !== 1) && ken.length) return { role: '大吉', why: `${hs}，同时主角宫和三方宫，是 Yogakaraka` };
  if (houses.includes(1)) return { role: '吉', why: `${hs}，是命主星` };
  if (tri.length && !dus.length) return { role: '吉', why: `${hs}，主三方宫` };
  if (dus.length && !tri.length) return { role: '凶', why: `${hs}，主难宫` };
  if (ken.length && NATURAL_BENEFIC.includes(id) && !tri.length) return { role: '中性', why: `${hs}，自然吉星主角宫，吉性减弱` };
  if (tri.length && dus.length) return { role: '中性', why: `${hs}，三方宫和难宫都主，吉凶参半` };
  return { role: '中性', why: hs };
}

const NAK_TEXT = [
  '敏捷、开创，有疗愈天赋，做事快。', '承担力强、爱憎分明，人生常有转变的课题。', '锐利直接、有原则，像火一样能断能炼。',
  '有美感和魅力，重享受和物质安稳。', '好奇、爱探索，总在寻找，心思灵活。', '情绪强烈，经历风暴后成长，思想深刻。',
  '回归与复原，乐观宽厚，常失而复得。', '滋养、守护，是最吉的星宿之一，有责任感。', '敏锐、洞察人心、有谋略，也容易多疑。',
  '重家族和传承，有尊贵感和领导欲。', '爱享受、浪漫，有创造力。', '可靠、重承诺，乐于助人和合作。',
  '手巧务实、幽默，善于技艺。', '审美好，爱设计和打造，有个人魅力。', '独立灵活，像风一样自由，善交际。',
  '目标感强、执着，为了目标全力以赴。', '重友情和忠诚，能在逆境中合作成事。', '有担当和保护欲，也有权力欲和好胜心。',
  '追根究底，喜欢推倒重来，经历连根拔起的变化。', '自信、不服输，有感染力。', '正直持久，重原则，最终能赢。',
  '善于倾听、好学，重知识和传承。', '有节奏感，和音乐、财富有缘，在团体里有存在感。', '独立神秘，有疗愈和研究的天赋，爱独处。',
  '理想主义、热烈，两面性强。', '深沉稳重，有灵性和自制力。', '温和慈悲，善于照顾和引导人。',
];

export function vedicExtra(c: VedicChart): Relation[] {
  const out: Relation[] = [];
  const real = c.planets.filter((p) => p.id !== 'rahu' && p.id !== 'ketu');
  const pk = (id: PlanetId) => `vd:planet:${PLANET_NAMES[id]}`;

  // 功能吉凶星
  const roles = c.planets.map((p) => ({ p, r: functionalRole(c, p.id) }));
  const list = (role: Role['role']) => roles.filter((x) => x.r.role === role).map((x) => PLANET_NAMES[x.p.id]);
  out.push({
    title: `功能吉星：${[...list('大吉'), ...list('吉')].join('、') || '无'}`,
    text: `按${c.houseBase === 'lagna' ? '上升' : '月亮'}起宫，看每颗星主管哪几宫：${roles.map((x) => `${PLANET_NAMES[x.p.id]}${x.r.role}（${x.r.why}）`).join('；')}。功能吉星的大运和它所在的宫更顺，功能凶星的大运要多用心。`,
    weight: 8,
    keys: c.planets.map((p) => pk(p.id)),
  });

  // 九分盘
  for (const p of c.planets) {
    if (p.sign === p.navamsa) out.push({ title: `${PLANET_NAMES[p.id]}同宫（Vargottama）`, text: `${PLANET_NAMES[p.id]}在本命盘和九分盘（D9）都在${SIGNS[p.sign]}，叫 Vargottama，力量稳固、表现可靠，接近入旺的效果。`, weight: 7, keys: [pk(p.id)] });
  }
  for (const p of real) {
    const d9 = dignity(p.id, p.navamsa);
    if (!d9) continue;
    const d1 = p.dignity;
    const strongD9 = d9 === '入旺' || d9 === '入庙';
    const tone = strongD9
      ? d1 === '落陷'
        ? `本命落陷但 D9 ${d9}，先弱后强，经过磨炼能翻身`
        : `D9 ${d9}，内在力量${d9 === '入旺' ? '强' : '稳'}，晚年和婚后更显`
      : d1 === '入旺' || d1 === '入庙'
        ? `本命${d1}但 D9 落陷，外强中干，表面风光、内里虚`
        : 'D9 落陷，内在力量弱，它主管的事后劲不足';
    out.push({ title: `${PLANET_NAMES[p.id]} D9${d9}`, text: `${PLANET_NAMES[p.id]}在九分盘落${SIGNS[p.navamsa]}，${d9}。${tone}。九分盘看一颗星的内在品质，也是看婚姻的主要分盘。`, weight: 6, keys: [pk(p.id)] });
  }
  if (c.lagna) {
    const seventh = signLord((c.lagna.sign + 6) % 12);
    const s = c.planets.find((x) => x.id === seventh)!;
    out.push({ title: `第7宫主${PLANET_NAMES[seventh]}在 D9 落${SIGNS[s.navamsa]}`, text: `看婚姻时把第7宫主放到九分盘里看：${PLANET_NAMES[seventh]}在 D9 的${SIGNS[s.navamsa]}${dignity(seventh, s.navamsa) ? `，${dignity(seventh, s.navamsa)}` : ''}，代表伴侣和婚姻的内在质量。`, weight: 5, keys: [pk(seventh)] });
  }

  // 土星七年半：按所选年份的参考日期
  const sat = c.transits.saturn.find((t) => c.refDate >= t.from && c.refDate < t.to) ?? c.transits.saturn[0];
  if (sat) {
    const st = saturnFromMoon(sat.fromMoon);
    out.push({
      title: st ? `${c.year} 年土星：${st.replace(/（.*）/, '')}` : `${c.year} 年土星在月亮第${sat.fromMoon}宫`,
      text: `${c.year} 年土星行经${SIGNS[sat.sign]}，在本命月亮起算的第${sat.fromMoon}宫。${st ? `${st}，是土星压力最重的时段之一，主责任加重、步调放慢，要稳扎稳打、照顾身体和情绪。` : '不在七年半和第4、8宫，土星压力不算重。'}`,
      weight: st ? 9 : 4,
      keys: [pk('saturn'), pk('moon')],
    });
  }

  // 月亮星宿
  const nak = c.moon.nak;
  out.push({ title: `月亮星宿：${NAKSHATRAS[nak][1]}宿（${NAKSHATRAS[nak][0]}）`, text: `月亮落在第${nak + 1}宿 ${NAKSHATRAS[nak][0]}（对应二十八宿的${NAKSHATRAS[nak][1]}宿）第${c.moon.pada}足。${NAK_TEXT[nak]}吠陀占星里月亮星宿最能反映一个人的心性，大运也从它起算。`, weight: 8, keys: [pk('moon')] });

  return out;
}
