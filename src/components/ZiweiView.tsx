import { Component, useMemo, useState, type ReactNode } from 'react';
import { Iztrolabe } from 'react-iztro';
import { currentMonthIndex } from '../lib/months';
import { ziweiBoard } from '../ziwei/board';
import { withRelated, ziweiLookup, type Hint } from '../hints/resolve';
import { ziweiDecades, ziweiMonths, ziweiYear } from '../ziwei/months';
import { ziweiRelations } from '../ziwei/relations';
import './chart.css';
import { ziweiTopic } from '../topics/ziwei';
import { RelationList } from './RelationList';
import { TopicList } from './TopicList';
import { PeriodGrid } from './PeriodGrid';
import { YearGrid } from './YearGrid';
import { ZiweiBoard } from './ZiweiBoard';
import type { Relation } from '../bazi/relations';
import type { ZiweiInput } from '../ziwei/input';
import './ziwei.css';

// 日期不合法时 iztro 会抛错，统一按排不出来处理。
function attempt<T>(f: () => T, fallback: T): T {
  try {
    return f();
  } catch {
    return fallback;
  }
}

interface Props {
  input: ZiweiInput;
  horoscopeDate: Date;
  part: 'natal' | 'luck' | 'points';
  onHint: (h: Hint) => void;
  onYear: (y: number) => void;
}

// iztro、react-iztro 体积大，这个组件由 ClientPage 懒加载。
export default function ZiweiView(props: Props) {
  const key = JSON.stringify(props.input);
  const rels = useMemo(() => attempt(() => ziweiRelations(props.input), []), [key]);
  if (props.part === 'points') {
    const board = attempt(() => ziweiBoard(props.input, props.horoscopeDate), null);
    return <TopicList rels={rels} all={<RelationList items={rels} />} view={(t) => (board ? ziweiTopic(board, t) : { items: [], keys: [] })} />;
  }
  if (props.part === 'luck') return <Luck {...props} />;
  return <Natal key={key} {...props} rels={rels} />;
}

function Natal({ input, horoscopeDate, onHint, rels }: Props & { rels: Relation[] }) {
  const [full, setFull] = useState(false);
  const board = useMemo(() => attempt(() => ziweiBoard(input, horoscopeDate), null), [horoscopeDate]);
  if (!board) return <p className="hint">这个日期排不出紫微盘，检查一下农历日期和闰月。</p>;
  return (
    <>
      {full ? (
        <section className="block chart-block">
          <div
            className="ziwei-wrap"
            data-hscroll
            onClick={(e) => {
              const h = withRelated(ziweiLookup(e.target as HTMLElement), rels);
              if (h) onHint(h);
            }}
          >
            <Boundary>
              <Iztrolabe width="100%" lang="zh-CN" horoscopeDate={horoscopeDate} {...input} />
            </Boundary>
          </div>
        </section>
      ) : (
        <ZiweiBoard board={board} onHint={(h) => onHint(withRelated(h, rels)!)} />
      )}
      <div className="board-foot">
        <span>{full ? '左右滑动看全' : '点星看星，点宫名看整宫和三方四正'}</span>
        <button type="button" className="link" onClick={() => setFull(!full)}>{full ? '回到简盘' : '看完整大盘'}</button>
      </div>
    </>
  );
}

function Luck({ input, horoscopeDate, onHint, onYear }: Props) {
  const key = JSON.stringify(input);
  const year = horoscopeDate.getFullYear();
  const birthYear = Number(input.birthday.split('-')[0]);
  const months = useMemo(() => attempt(() => ziweiMonths(input, year), []), [key, year]);
  const decades = useMemo(() => attempt(() => ziweiDecades(input, year), []), [key, year]);
  const yearly = useMemo(() => attempt(() => ziweiYear(input, horoscopeDate), null), [key, horoscopeDate]);
  const decade = decades.find((d) => d.current);
  const nowMonth = currentMonthIndex(months.map((m) => m.start), year);
  const muts = (xs: { star: string; m: string; palace: string }[]) => xs.map((x) => `${x.star}化${x.m}入${x.palace}`).join('，');
  if (!decades.length) return <p className="hint">这个日期排不出紫微盘，检查一下农历日期和闰月。</p>;
  const showDecade = (d: (typeof decades)[number]) => {
    const [first, ...rest] = d.relations;
    onHint({ title: `大限 ${d.range[0]}–${d.range[1]} 岁 · ${d.stem}${d.branch}`, lines: [first.text, `大限四化：${muts(d.mutagens)}。`], related: rest });
  };
  return (
    <section className="block chart-block">
      <div className="chart">
        <PeriodGrid
          title="大限"
          extra="走到本命哪一宫，再点一下看解释"
          cols={6}
          wide={12}
          items={decades.map((d) => ({ key: d.range[0], top: [`${d.range[0]}–${d.range[1]}`, `${d.stem}${d.branch}`], main: d.palace, tags: d.tags, on: d.current }))}
          onPick={(i) => (decades[i].current ? showDecade(decades[i]) : onYear(birthYear + decades[i].range[0] - 1))}
        />
        <YearGrid from={decade ? birthYear + decade.range[0] - 1 : birthYear} to={decade ? birthYear + decade.range[1] - 1 : birthYear + decades[0].range[0] - 2} year={year} birthYear={birthYear} onPick={onYear} />
        {yearly && (
          <button
            type="button"
            className="zw-year-line"
            onClick={() => {
              const [first, ...rest] = yearly.relations;
              onHint({ title: `${yearly.year} 流年 · ${yearly.stem}${yearly.branch}`, lines: [first.text, `流年四化：${muts(yearly.mutagens)}。`], related: rest });
            }}
          >
            <strong>{yearly.year} 流年</strong> 命宫走本命{yearly.palace === '命宫' ? '命宫' : `${yearly.palace}宫`}
            {yearly.tags.map((t) => <em key={t} className="yue-tag">{t}</em>)}
            <span className="more">看详情 ›</span>
          </button>
        )}
        {months.length > 0 && (
          <PeriodGrid
            title="流月"
            extra="农历月，命宫落本命哪宫，点开看"
            cols={6}
            wide={12}
            items={months.map((m, k) => ({ key: m.label, top: [m.label, m.start], main: m.palace, tags: m.tags, today: k === nowMonth }))}
            onPick={(k) => {
              const m = months[k];
              const [first, ...rest] = m.relations;
              onHint({ title: `${m.label}（${m.start}起）· 流月${m.stem}${m.branch}`, lines: [first.text, `流月四化：${muts(m.mutagens)}。`], related: rest });
            }}
          />
        )}
      </div>
    </section>
  );
}

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <p className="hint">这个日期排不出紫微盘，检查一下农历日期和闰月。</p> : this.props.children;
  }
}
