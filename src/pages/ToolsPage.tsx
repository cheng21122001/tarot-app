import { useDeferredValue, useMemo, useState } from 'react';
import { birthOf, hoursOf, JIA_ZI, monthsOf, reverse } from '../almanac/reverse';
import { dayHits, dayInfo, monthGrid } from '../almanac/calendar';
import { Gz } from '../components/Gz';
import { RelationItems } from '../components/HintCard';
import type { BirthInfo, Client } from '../domain/types';
import { DICT_KINDS, searchDict, type DictKind } from '../hints/dictionary';
import { JIEQI } from '../hints/nayin';
import { usePersist } from '../lib/usePersist';
import './tools.css';

const TOOLS = ['万年历', '四柱反推', '查词'] as const;

// 工具：不属于哪位命主、随手要查的东西。
export default function ToolsPage(props: { clients: Client[]; onOpen: (id: string) => void; onCreate: (b: BirthInfo) => void }) {
  const [tool, setTool] = usePersist<(typeof TOOLS)[number]>('guan-tool', TOOLS);
  return (
    <div className="page tools">
      <h1 className="tool-title">工具</h1>
      <div className="system-tabs tools-tabs">
        {TOOLS.map((t) => <button type="button" key={t} className={t === tool ? 'on' : ''} aria-pressed={t === tool} onClick={() => setTool(t)}>{t}</button>)}
      </div>
      {tool === '万年历' && <Almanac clients={props.clients} onOpen={props.onOpen} />}
      {tool === '四柱反推' && <Reverse onCreate={props.onCreate} />}
      {tool === '查词' && <Dictionary />}
    </div>
  );
}

const YEARS = Array.from({ length: 201 }, (_, i) => 1900 + i);

function Almanac({ clients, onOpen }: { clients: Client[]; onOpen: (id: string) => void }) {
  const now = new Date();
  const today = { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
  const [at, setAt] = useState(today);
  const cells = useMemo(() => monthGrid(at.y, at.m), [at.y, at.m]);
  const info = useMemo(() => dayInfo(at.y, at.m, at.d), [at]);
  const hits = useMemo(() => dayHits(info.pillars[2], at.m, at.d, clients), [info, clients]);
  const isToday = (c: { y: number; m: number; d: number }) => c.y === today.y && c.m === today.m && c.d === today.d;
  // 换月时尽量停在同一天；月份天数不够就停在最后一天
  const go = (y: number, m: number) => {
    const t = new Date(y, m - 1, 1);
    if (t.getFullYear() < 1900 || t.getFullYear() > 2100) return;
    const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
    setAt({ y: t.getFullYear(), m: t.getMonth() + 1, d: Math.min(at.d, last) });
  };
  return (
    <div className="alm">
      <section>
        <div className="alm-bar">
          <button type="button" className="alm-arrow" aria-label="上个月" onClick={() => go(at.y, at.m - 1)}>‹</button>
          <select aria-label="年份" value={at.y} onChange={(e) => go(Number(e.target.value), at.m)}>{YEARS.map((y) => <option key={y} value={y}>{y} 年</option>)}</select>
          <select aria-label="月份" value={at.m} onChange={(e) => go(at.y, Number(e.target.value))}>{Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{i + 1} 月</option>)}</select>
          <button type="button" className="alm-arrow" aria-label="下个月" onClick={() => go(at.y, at.m + 1)}>›</button>
          <button type="button" className="link" disabled={isToday(at)} onClick={() => setAt(today)}>今天</button>
        </div>
        <div className="alm-week" aria-hidden="true">{[...'一二三四五六日'].map((w) => <span key={w}>{w}</span>)}</div>
        <div className="alm-grid">
          {cells.map((c) => (
            <button
              type="button"
              key={`${c.m}-${c.d}`}
              className={`${c.inMonth ? '' : 'out'}${c.y === at.y && c.m === at.m && c.d === at.d ? ' on' : ''}${isToday(c) ? ' is-now' : ''}`}
              aria-pressed={c.y === at.y && c.m === at.m && c.d === at.d}
              onClick={() => setAt({ y: c.y, m: c.m, d: c.d })}
            >
              <b>{c.d}</b>
              <span className="kai">{c.gz}</span>
              <small className={c.strong ? 'strong' : ''}>{c.note}</small>
            </button>
          ))}
        </div>
        <div className="alm-jie"><RelationItems key={`${at.y}-${at.m}`} items={info.jie.map((j) => ({ title: `${j.name} ${j.at}`, text: JIEQI[j.name] ?? '' }))} /></div>
      </section>

      <section className="alm-day">
        <h2>{at.m}月{at.d}日 {info.week} <small>{info.lunar}</small></h2>
        <div className="alm-pillars">
          {info.pillars.map((p, i) => (
            <div key={i}>
              <small>{'年月日'[i]}</small>
              <Gz text={p[0]} /><Gz text={p[1]} />
            </div>
          ))}
        </div>
        <h3>十二时辰</h3>
        <div className="alm-hours">
          {info.hours.map((h, i) => <span key={h}><small>{i === 0 ? 0 : i * 2 - 1}–{i * 2 + 1}点</small><b className="kai">{h}</b></span>)}
        </div>
        <h3>这天和命主的日柱</h3>
        {hits.length ? (
          <dl className="alm-hits">
            {hits.map((h) => (
              <div key={h.name}>
                <dt>{h.name}</dt>
                <dd>{h.clients.map((c) => <button type="button" key={c.id} className="kai" onClick={() => onOpen(c.id)}>{c.name || '未填称呼'}</button>)}</dd>
              </div>
            ))}
          </dl>
        ) : <p className="hint">{clients.length ? '没有冲合到谁。' : '名单里还没有命主。'}</p>}
      </section>
    </div>
  );
}

function Reverse({ onCreate }: { onCreate: (b: BirthInfo) => void }) {
  const [gz, setGz] = useState({ year: '', month: '', day: '', hour: '' });
  const months = gz.year ? monthsOf(gz.year) : [];
  const hours = gz.day ? hoursOf(gz.day) : [];
  const ready = gz.year && gz.month && gz.day;
  const found = useMemo(() => (ready ? reverse(gz.year, gz.month, gz.day, gz.hour || null) : []), [gz]);
  // 换了年柱，月支不变、月干跟着变；换日柱时时支不变、时干跟着变
  const setYear = (year: string) => setGz({ ...gz, year, month: monthsOf(year).find((m) => m[1] === gz.month[1]) ?? '' });
  const setDay = (day: string) => setGz({ ...gz, day, hour: gz.hour ? hoursOf(day)[hours.indexOf(gz.hour)] : '' });
  const pick = (label: string, value: string, list: string[], on: (v: string) => void, empty: string, name = (v: string, _i: number) => v) => (
    <label className="field">
      <span>{label}</span>
      <select value={value} disabled={!list.length} onChange={(e) => on(e.target.value)}>
        <option value="">{empty}</option>
        {list.map((v, i) => <option key={v} value={v}>{name(v, i)}</option>)}
      </select>
    </label>
  );
  return (
    <>
      <p className="hint">只知道四柱、不知道生日时用。找 1900 到 2100 年里对得上的日子，按钟表时间、0 点换日来算。</p>
      <div className="rev-pick">
        {pick('年柱', gz.year, JIA_ZI, setYear, '选')}
        {pick('月柱', gz.month, months, (month) => setGz({ ...gz, month }), gz.year ? '选' : '先选年柱')}
        {pick('日柱', gz.day, JIA_ZI, setDay, '选')}
        {pick('时柱', gz.hour, hours, (hour) => setGz({ ...gz, hour }), gz.day ? '不详' : '先选日柱', (v, i) => (i === 12 ? `${v}（23点后）` : v))}
      </div>
      {ready && (found.length ? (
        <ul className="rows rev-list">
          {found.map((f) => (
            <li key={f.date}>
              <button type="button" className="row" onClick={() => onCreate(birthOf(f))}>
                <span className="row-main"><span className="row-title">{f.text}</span><small>{f.lunar}{gz.hour && ` ${gz.hour[1]}时`}</small></span>
                <span className="row-sub">建成命主 ›</span>
              </button>
            </li>
          ))}
        </ul>
      ) : <p className="empty">这两百年里没有这样的四柱，检查一下有没有选错。</p>)}
    </>
  );
}

function Dictionary() {
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<DictKind | '全部'>('全部');
  const query = useDeferredValue(q);
  const list = useMemo(() => searchDict(query, kind), [query, kind]);
  const [limit, setLimit] = useState(60);
  return (
    <>
      <input type="search" aria-label="查词" placeholder="搜一个词，如 伤官、华盖、天机、圣杯三" value={q} onChange={(e) => { setQ(e.target.value); setLimit(60); }} />
      <div className="topics" role="group" aria-label="哪一类">
        {(['全部', ...DICT_KINDS] as const).map((k) => <button type="button" key={k} className={k === kind ? 'on' : ''} aria-pressed={k === kind} onClick={() => { setKind(k); setLimit(60); }}>{k}</button>)}
      </div>
      {list.length ? (
        <section className="rel-block">
          <RelationItems key={`${query}${kind}`} items={list.slice(0, limit).map((e) => ({ title: `${e.term}${kind === '全部' ? ` · ${e.kind}${e.group && e.group !== e.kind ? e.group : ''}` : e.group && e.group !== e.kind ? ` · ${e.group}` : ''}`, text: e.text }))} open={Boolean(query.trim())} />
          {list.length > limit && <button type="button" className="link" onClick={() => setLimit(limit + 100)}>还有 {list.length - limit} 条</button>}
        </section>
      ) : <p className="empty">{query.trim() ? '没有这个词。' : '搜一个词，或者选一类翻着看。'}</p>}
    </>
  );
}
