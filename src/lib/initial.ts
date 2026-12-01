// 按拼音首字母给称呼分组排序。不引拼音库：用浏览器自带的拼音排序规则，和每个字母的第一个汉字比大小。
const collator = new Intl.Collator('zh-CN-u-co-pinyin');
const BOUNDS = [...'阿八嚓哒妸发旮哈讥咔垃妈拏噢妑七呥仨他屲夕丫帀'];
const LETTERS = 'ABCDEFGHJKLMNOPQRSTWXYZ';

export function initialOf(name: string): string {
  const ch = name.trim()[0] ?? '';
  if (/[a-z]/i.test(ch)) return ch.toUpperCase();
  if (!/\p{Script=Han}/u.test(ch)) return '#';
  let letter = '#';
  BOUNDS.forEach((b, i) => {
    if (collator.compare(ch, b) >= 0) letter = LETTERS[i];
  });
  return letter;
}

// 按首字母分组，组内按拼音排；没填称呼或不是字母汉字开头的放最后一组「#」。
export function groupByInitial<T>(items: T[], nameOf: (x: T) => string): { letter: string; items: T[] }[] {
  const groups = new Map<string, T[]>();
  const sorted = [...items].sort((a, b) => collator.compare(nameOf(a).trim(), nameOf(b).trim()));
  for (const x of sorted) {
    const k = initialOf(nameOf(x));
    groups.set(k, [...(groups.get(k) ?? []), x]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a === '#' ? 1 : b === '#' ? -1 : a.localeCompare(b)))
    .map(([letter, items]) => ({ letter, items }));
}
