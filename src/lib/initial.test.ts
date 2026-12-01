import { describe, expect, it } from 'vitest';
import { groupByInitial, initialOf } from './initial';

describe('initialOf', () => {
  it('汉字取拼音首字母', () => {
    expect(['张三', '阿姨', '陈', '欧阳', '吕', '女'].map(initialOf)).toEqual(['Z', 'A', 'C', 'O', 'L', 'N']);
  });
  it('英文取大写首字母，其他归 #', () => {
    expect(['lily', 'Bob', '1号', '', '  '].map(initialOf)).toEqual(['L', 'B', '#', '#', '#']);
  });
});

describe('groupByInitial', () => {
  it('字母顺序分组，# 在最后，组内按拼音', () => {
    const g = groupByInitial(['赵', '', '陈', 'Amy', '程', '阿姨'], (x) => x);
    expect(g.map((x) => x.letter)).toEqual(['A', 'C', 'Z', '#']);
    expect(g[0].items).toEqual(['阿姨', 'Amy']);
    expect(g[1].items).toEqual(['陈', '程']);
  });
});
