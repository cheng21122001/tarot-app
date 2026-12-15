import { DECK, GROUP_LABELS } from '../cards/deck';
import { shenShaEntries } from '../bazi/shensha';
import { MEANINGS } from '../tarot/meanings';
import { DOORS, GODS, PALACE_INFO, STARS, STATES, STEMS } from '../qimen/meanings';
import { DI_SHI, FACTS, GAN, PILLAR, SHI_SHEN, WU_XING, ZHI } from './bazi';
import { GLOSSARY } from './glossary';
import { HOUSES, NAK_INFO, PLANETS, SIGNS, TERMS } from './vedic';
import { ADJ, BRIGHTNESS, GROUPS, MAJOR, MINOR, MUTAGEN, PALACES, SCOPES } from './ziwei';
import { NAKSHATRAS } from '../vedic/chart';
import { PANCHANG_TERMS } from '../vedic/panchang';
import { correspondence } from '../tarot/correspond';
import { GANZHI_REL, JIEQI, NAYIN } from './nayin';
import { PLANET_IN_HOUSE } from './vedic-house';
import { STAR_IN_PALACE } from './ziwei-palace';

// 查词：把散在各张盘里的解释收到一处。
export const DICT_KINDS = ['八字', '神煞', '紫微', '吠陀', '奇门', '塔罗', '节气', '术语'] as const;
export type DictKind = (typeof DICT_KINDS)[number];
export interface Entry {
  kind: DictKind;
  term: string;
  group: string;
  text: string;
}

const of = (kind: DictKind, group: string, table: Record<string, string>, name = (k: string) => k): Entry[] =>
  Object.entries(table).map(([k, text]) => ({ kind, group, term: name(k), text }));

export const ENTRIES: Entry[] = [
  ...of('八字', '十神', SHI_SHEN),
  ...of('八字', '天干', GAN),
  ...of('八字', '地支', ZHI),
  ...of('八字', '五行', WU_XING),
  ...of('八字', '柱', PILLAR),
  ...of('八字', '十二长生', DI_SHI),
  ...of('八字', '纳音', NAYIN),
  ...of('八字', '干支关系', GANZHI_REL),
  ...of('八字', '盘面', Object.fromEntries(Object.entries(FACTS).filter(([k]) => !(k in SHI_SHEN)))),
  ...shenShaEntries().map(([term, text]) => ({ kind: '神煞' as const, group: '神煞', term, text })),
  ...of('紫微', '主星', MAJOR),
  ...of('紫微', '辅星', MINOR),
  ...of('紫微', '宫位', PALACES, (k) => (k.endsWith('宫') ? k : `${k}宫`)),
  ...of('紫微', '四化', MUTAGEN, (k) => `化${k}`),
  ...Object.entries(STAR_IN_PALACE).flatMap(([star, m]) => Object.entries(m).map(([p, text]) => ({ kind: '紫微' as const, group: '主星落宫', term: `${star}在${p.endsWith('宫') ? p : `${p}宫`}`, text }))),
  ...of('紫微', '亮度', BRIGHTNESS),
  ...of('紫微', '杂曜', ADJ),
  ...of('紫微', '运限', SCOPES),
  ...GROUPS.map((g) => ({ kind: '紫微' as const, group: '神煞组', term: g.title, text: `${g.body}（${g.names.join('、')}）` })),
  ...of('吠陀', '行星', PLANETS),
  ...of('吠陀', '星座', SIGNS),
  ...HOUSES.slice(1).map((h) => ({ kind: '吠陀' as const, group: '宫位', term: h.replace(/：.*/, ''), text: h.replace(/^.*?：/, '') })),
  ...NAK_INFO.map((n, i) => ({ kind: '吠陀' as const, group: '星宿', term: `${NAKSHATRAS[i][1]}宿 ${NAKSHATRAS[i][0]}`, text: `守护神${n.deity}，象征${n.symbol}。${n.text}` })),
  ...of('吠陀', '名目', TERMS, (k) => (k === 'R' ? '逆行 R' : k)),
  ...Object.entries(PLANET_IN_HOUSE).flatMap(([pl, list]) => list.map((text, i) => ({ kind: '吠陀' as const, group: '行星落宫', term: `${pl}落第${i + 1}宫`, text }))),
  ...of('吠陀', 'Panchang', PANCHANG_TERMS),
  ...of('奇门', '八门', DOORS),
  ...of('奇门', '九星', STARS),
  ...of('奇门', '八神', GODS),
  ...of('奇门', '天干', STEMS),
  ...of('奇门', '宫位', PALACE_INFO, (k) => `${k}宫`),
  ...of('奇门', '旺衰', STATES),
  ...DECK.map((c) => ({ kind: '塔罗' as const, group: GROUP_LABELS[c.group], term: c.nameZh, text: `正位：${MEANINGS[c.id][0]}\n逆位：${MEANINGS[c.id][1]}\n${correspondence(c.id)}` })),
  ...of('节气', '', JIEQI),
  ...of('术语', '', Object.fromEntries(Object.entries(GLOSSARY).filter(([k]) => k.length > 1))),
];

// 名字完全对上的最前，其次名字里有，再次解释里提到。
export function searchDict(query: string, kind: DictKind | '全部'): Entry[] {
  const q = query.trim().toLowerCase();
  const pool = kind === '全部' ? ENTRIES : ENTRIES.filter((e) => e.kind === kind);
  if (!q) return kind === '全部' ? [] : pool;
  const rank = (e: Entry) => {
    const t = e.term.toLowerCase();
    return t === q ? 0 : t.startsWith(q) ? 1 : t.includes(q) ? 2 : e.text.toLowerCase().includes(q) || e.group === q ? 3 : 9;
  };
  return pool.map((e) => ({ e, r: rank(e) })).filter((x) => x.r < 9).sort((a, b) => a.r - b.r).map((x) => x.e);
}
