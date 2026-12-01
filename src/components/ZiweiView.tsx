import { Component, useMemo, type ReactNode } from 'react';
import { Iztrolabe } from 'react-iztro';
import { withRelated, ziweiLookup, type Hint } from '../hints/resolve';
import { ziweiPlain } from '../summary/plainZiwei';
import { ziweiDecades, ziweiMonths, ziweiYear } from '../ziwei/months';
import { ziweiRelations } from '../ziwei/relations';
import './chart.css';
import { RelationList } from './RelationList';
import type { ZiweiInput } from '../ziwei/input';
import './ziwei.css';

// react-iztro 体积大，这个组件由 ClientPage 懒加载。
export default function ZiweiView({ input, horoscopeDate, onHint }: { input: ZiweiInput; horoscopeDate: Date; onHint: (h: Hint) => void }) {
  const key = JSON.stringify(input);
  const rels = useMemo(() => {
    try {
      return ziweiRelations(input);
    } catch {
      return [];
    }
  }, [key]);
  const year = horoscopeDate.getFullYear();
  const months = useMemo(() => {
    try {
      return ziweiMonths(input, year);
    } catch {
      return [];
    }
  }, [key, year]);
  const decades = useMemo(() => {
    try {
      return ziweiDecades(input, year);
    } catch {
      return [];
    }
  }, [key, year]);
  const yearly = useMemo(() => {
    try {
      return ziweiYear(input, horoscopeDate);
    } catch {
      return null;
    }
  }, [key, horoscopeDate]);
  const plainText = useMemo(() => {
    try {
      return ziweiPlain(input, year, horoscopeDate);
    } catch {
      return '';
    }
  }, [key, year, horoscopeDate]);
  return (
    <>
      <section className="block chart-block">
        <div
          className="ziwei-wrap"
          onClick={(e) => {
            const h = withRelated(ziweiLookup(e.target as HTMLElement), rels);
            if (h) onHint(h);
          }}
        >
          <Boundary key={key}>
            <Iztrolabe width="100%" lang="zh-CN" horoscopeDate={horoscopeDate} {...input} />
          </Boundary>
        </div>
      </section>
      {decades.length > 0 && (
        <section className="block chart-block">
          <h3 className="chart-h">大限 <small>每十年一步，虚岁</small></h3>
          <div className="dayun" data-hscroll>
            {decades.map((d) => (
              <div
                key={d.range[0]}
                className={d.current ? 'now' : ''}
                onClick={() => {
                  const [first, ...rest] = d.relations;
                  onHint({ title: `大限 ${d.range[0]}–${d.range[1]} 岁 · ${d.stem}${d.branch}`, lines: [first.text, `大限四化：${d.mutagens.map((x) => `${x.star}化${x.m}入${x.palace}`).join('，')}。`], related: rest });
                }}
              >
                <small>{d.range[0]}–{d.range[1]}</small>
                <span className="g">{d.palace === '命宫' ? '命' : d.palace}</span>
                {d.tags.map((t) => <em key={t} className="yue-tag">{t}</em>)}
              </div>
            ))}
          </div>
          {yearly && (
            <button
              type="button"
              className="zw-year-line"
              onClick={() => {
                const [first, ...rest] = yearly.relations;
                onHint({ title: `${yearly.year} 流年 · ${yearly.stem}${yearly.branch}`, lines: [first.text, `流年四化：${yearly.mutagens.map((x) => `${x.star}化${x.m}入${x.palace}`).join('，')}。`], related: rest });
              }}
            >
              <strong>{yearly.year} 流年</strong> 命宫走本命{yearly.palace === '命宫' ? '命宫' : `${yearly.palace}宫`}
              {yearly.tags.map((t) => <em key={t} className="yue-tag">{t}</em>)}
              <span className="more">看详情 ›</span>
            </button>
          )}
        </section>
      )}
      {months.length > 0 && (
        <section className="block chart-block">
          <h3 className="chart-h">{horoscopeDate.getFullYear()} 年流月 <small>农历月，流月命宫落本命哪宫</small></h3>
          <div className="liuyue">
            {months.map((m) => (
              <div
                key={m.label}
                className={m.tags.length ? 'marked' : ''}
                onClick={() => {
                  const [first, ...rest] = m.relations;
                  onHint({ title: `${m.label}（${m.start}起）· 流月${m.stem}${m.branch}`, lines: [first.text, `流月四化：${m.mutagens.map((x) => `${x.star}化${x.m}入${x.palace}`).join('，')}。`], related: rest });
                }}
              >
                <span className="g">{m.label}</span>
                <small>{m.start} 起</small>
                <small>{m.palace === '命宫' ? '命宫' : `${m.palace}宫`}</small>
                {m.tags.map((t) => <em key={t} className="yue-tag">{t}</em>)}
              </div>
            ))}
          </div>
        </section>
      )}
      <RelationList items={rels} plain={plainText} />
    </>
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
