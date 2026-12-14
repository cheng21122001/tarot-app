import { describe, expect, it } from 'vitest';
import { buildChart } from '../bazi/chart';
import { baziRelations } from '../bazi/relations';
import type { BirthInfo } from '../domain/types';
import { searchDict } from '../hints/dictionary';
import { drawRest } from '../tarot/draw';
import { buildVedicChart } from '../vedic/chart';
import { ziweiBoard } from '../ziwei/board';
import { toZiweiInput } from '../ziwei/input';
import { baziTopic } from './bazi';
import { relatedTo, TOPICS, type Topic } from './topics';
import { vedicTopic } from './vedic';
import { ziweiTopic } from './ziwei';

const b: BirthInfo = { calendar: 'solar', date: '2000-08-16', leapMonth: false, time: '04:30', gender: 'female', place: { name: '成都', lat: 30.66, lon: 104.07, tz: 'Asia/Shanghai' } };
const all = TOPICS.slice(1) as Topic[];

describe('按事看', () => {
  it('三套盘每件事都有内容，没有漏空的字', () => {
    const board = ziweiBoard(toZiweiInput(b)!, new Date(2026, 5, 1));
    for (const gender of ['male', 'female'] as const) {
      const c = buildChart({ ...b, gender }, 2026)!;
      const v = buildVedicChart(b, 2026)!;
      for (const t of all) {
        for (const x of [baziTopic(c, t), ziweiTopic(board, t), vedicTopic(v, t, gender === 'female')]) {
          expect(x.items.length, t).toBeGreaterThan(0);
          for (const i of x.items) expect(i.title + i.text).not.toMatch(/undefined|null|NaN|。。|，。/);
        }
      }
    }
  });
  it('感情：看日支，女命看官杀、男命看财星', () => {
    const titles = (gender: 'male' | 'female') => baziTopic(buildChart({ ...b, gender }, 2026)!, '感情').items.map((i) => i.title);
    expect(titles('female')[0]).toBe('日支 · 配偶宫');
    expect(titles('female')[1]).toMatch(/^官杀/);
    expect(titles('male')[1]).toMatch(/^财星/);
  });
  it('只挑和这几处有关的要点；时辰不详也不出错', () => {
    const c = buildChart(b, 2026)!;
    const rels = baziRelations(c);
    const v = baziTopic(c, '感情');
    expect(relatedTo(v, rels).length).toBeLessThan(rels.length);
    expect(baziTopic(buildChart({ ...b, time: null }, 2026)!, '子女').items[0].text).toContain('时辰不详');
  });
});

it('查词：名字对上的排最前', () => {
  expect(searchDict('伤官', '全部')[0].term).toBe('伤官');
  expect(searchDict('华盖', '神煞')[0].kind).toBe('神煞');
  expect(searchDict('', '塔罗')).toHaveLength(78);
  expect(searchDict('', '全部')).toEqual([]);
});

it('随机抽牌：不重复，已有的不动', () => {
  const keep = { id: drawRest([null])[0]!.id, reversed: false };
  const r = drawRest([keep, ...Array(77).fill(null)]);
  expect(r[0]).toBe(keep);
  expect(new Set(r.map((x) => x!.id)).size).toBe(78);
});
