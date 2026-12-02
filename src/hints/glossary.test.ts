import { describe, expect, it } from 'vitest';
import { findTerms } from './glossary';

describe('看不懂的词', () => {
  it('长词优先，不重复拆短词，单字不列', () => {
    const t = findTerms(['日主身弱，用神取木，调候取壬，化忌入官禄宫，三方四正']).map((x) => x.term);
    expect(t).toEqual(expect.arrayContaining(['日主', '身弱', '用神', '调候', '化忌', '三方四正']));
    expect(t).not.toContain('忌');
  });
});
