import type { Relation } from '../bazi/relations';

// 按事看盘：想看一件事时，盘上该看哪几处、那里现在是什么。只列位置和名目，不下结论。
export const TOPICS = ['全部', '感情', '事业', '钱财', '学业', '家人', '子女', '身体'] as const;
export type Topic = Exclude<(typeof TOPICS)[number], '全部'>;

export interface TopicView {
  items: { title: string; text: string }[];
  keys: string[]; // 牵涉到的位置，用来从要点里挑出相关的几条
}

// 调候、取格、日主强弱说的是全盘，哪件事都沾边，留在「全部」里看。
export const relatedTo = (v: TopicView, rels: Relation[]) => rels.filter((r) => !/^(调候|取格|日主)/.test(r.title) && r.keys.some((k) => v.keys.includes(k)));
