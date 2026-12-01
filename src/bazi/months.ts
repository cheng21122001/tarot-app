import type { BaziChart, LiuYue } from './chart';
import { periodRelations, type Relation } from './relations';

// 流月引动原局：完整的关系（点开看），和格子里的短批注。
export function monthRelations(c: BaziChart, m: LiuYue): Relation[] {
  return periodRelations(c, { label: "本月", key: `bz:流月:${m.ganZhi}`, gz: m.ganZhi, ss: m.shiShen });
}

// 只给分量重的写短批注，最多两条：冲日支、合日干、伏吟、反吟、成三刑、成局。
export function monthTags(c: BaziChart, m: LiuYue): string[] {
  const tags: string[] = [];
  for (const r of monthRelations(c, m)) {
    if (r.weight < 6) continue;
    const t = r.title;
    const hit = t.match(/(冲|合)(年|月|日|时)(干|支)/);
    const tag = hit ? `${hit[1]}${hit[2]}${hit[3]}` : /反吟/.test(t) ? '反吟' : /伏吟/.test(t) ? '伏吟' : /三刑/.test(t) ? '成三刑' : /局$/.test(t) ? '成三合' : '';
    if (tag && !tags.includes(tag)) tags.push(tag);
    if (tags.length === 2) break;
  }
  return tags;
}
