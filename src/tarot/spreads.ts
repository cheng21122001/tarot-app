export interface Spread {
  id: string;
  name: string;
  positions: { name: string; desc: string }[];
}

export const SPREADS: Spread[] = [
  { id: 'one', name: '单张', positions: [{ name: '指引', desc: '对这件事最直接的提示。' }] },
  {
    id: 'three',
    name: '三张',
    positions: [
      { name: '过去', desc: '这件事的来由，已经发生、正在退场的影响。' },
      { name: '现在', desc: '眼下的状态和核心。' },
      { name: '未来', desc: '照现在的方向走下去，接下来的走向。' },
    ],
  },
  {
    id: 'advice',
    name: '现状·阻碍·建议',
    positions: [
      { name: '现状', desc: '眼下的状态。' },
      { name: '阻碍', desc: '卡住的地方，或需要面对的问题。' },
      { name: '建议', desc: '可以怎么做。' },
    ],
  },
  {
    id: 'relation',
    name: '关系',
    positions: [
      { name: '你', desc: '你在这段关系里的状态和想法。' },
      { name: '对方', desc: '对方的状态和想法。' },
      { name: '关系', desc: '两人之间目前的连接和走向。' },
    ],
  },
  {
    id: 'choice',
    name: '二选一',
    positions: [
      { name: '现状', desc: '做选择时的处境和心态。' },
      { name: '选 A 的过程', desc: '选第一条路会经历什么。' },
      { name: '选 A 的结果', desc: '第一条路走下去的结果。' },
      { name: '选 B 的过程', desc: '选第二条路会经历什么。' },
      { name: '选 B 的结果', desc: '第二条路走下去的结果。' },
    ],
  },
  {
    id: 'celtic',
    name: '凯尔特十字',
    positions: [
      { name: '现状', desc: '问题的核心，眼下的处境。' },
      { name: '阻碍', desc: '横在现状上的挑战或助力。' },
      { name: '根基', desc: '深层原因，潜意识里的东西。' },
      { name: '过去', desc: '正在离开的影响。' },
      { name: '目标', desc: '意识层面想要的、可能达到的最好结果。' },
      { name: '近未来', desc: '接下来不久会发生的事。' },
      { name: '自己', desc: '问卜者自己的态度和位置。' },
      { name: '环境', desc: '周围的人和外部环境。' },
      { name: '希望与恐惧', desc: '心里期待或害怕的东西。' },
      { name: '结果', desc: '照目前的方向发展下去的结果。' },
    ],
  },
  {
    id: 'body-mind',
    name: '身心灵',
    positions: [
      { name: '身体', desc: '身体和现实层面的状态。' },
      { name: '心理', desc: '想法和情绪的状态。' },
      { name: '灵性', desc: '更深一层、关于意义和方向的状态。' },
    ],
  },
  {
    id: 'elements',
    name: '四元素',
    positions: [
      { name: '火 · 行动', desc: '做事的劲头和正在推的事。' },
      { name: '水 · 感情', desc: '情绪、关系和内心感受。' },
      { name: '风 · 想法', desc: '思路、沟通和要做的决定。' },
      { name: '土 · 现实', desc: '钱、身体、具体的物质条件。' },
    ],
  },
  {
    id: 'lovers',
    name: '恋人金字塔',
    positions: [
      { name: '你', desc: '你在这段关系里的想法。' },
      { name: '对方', desc: '对方的想法。' },
      { name: '现状', desc: '两人之间现在的样子。' },
      { name: '走向', desc: '照现在的方向，关系接下来的样子。' },
    ],
  },
  {
    id: 'horseshoe',
    name: '马蹄',
    positions: [
      { name: '过去', desc: '这件事的来由。' },
      { name: '现在', desc: '眼下的状态。' },
      { name: '隐藏的影响', desc: '还没看到、但在起作用的东西。' },
      { name: '阻碍', desc: '卡住的地方。' },
      { name: '周围', desc: '身边的人和外部环境。' },
      { name: '建议', desc: '可以怎么做。' },
      { name: '结果', desc: '照目前的方向发展下去的样子。' },
    ],
  },
  {
    id: 'year',
    name: '十二个月',
    positions: [
      { name: '全年', desc: '这一年的主题。' },
      ...[...Array(12)].map((_, i) => ({ name: `${i + 1}月`, desc: `这一年第${i + 1}个月的主题。` })),
    ],
  },
];

export function customSpread(n: number): Spread {
  return { id: `custom-${n}`, name: '自定', positions: [...Array(n)].map((_, i) => ({ name: `第${i + 1}张`, desc: '' })) };
}
