import { useCallback, useMemo, useState } from 'react';
import { HintCard } from '../components/HintCard';
import { RelationList } from '../components/RelationList';
import { withRelated, type Hint } from '../hints/resolve';
import { buildQimen, METHOD_LABELS, type Method, type QimenChart, type QPalace } from '../qimen/chart';
import { DOORS, GODS, PALACE_INFO, QUESTIONS, STARS, STATES, STEMS } from '../qimen/meanings';
import { palaceSummary, qimenRelations, type Target } from '../qimen/relations';
import { useWide } from '../lib/useMedia';
import './qimen.css';

type Q = keyof typeof QUESTIONS;
const pad = (n: number) => String(n).padStart(2, '0');
const toInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const gong = (p: string) => (p === '中' ? '中宫' : `${p}宫`);

// 由 App 懒加载：奇门库和繁简转换只在打开奇门时下载。
export default function QimenPage() {
  const [when, setWhen] = useState(() => toInput(new Date()));
  const [method, setMethod] = useState<Method>('拆補');
  const [question, setQuestion] = useState<Q>('general');
  const [target, setTarget] = useState<Target>('male');
  const [hint, setHint] = useState<Hint | null>(null);
  const wide = useWide();
  const closeHint = useCallback(() => setHint(null), []);

  const chart = useMemo<QimenChart | null>(() => {
    const d = new Date(when);
    if (Number.isNaN(d.getTime())) return null;
    try {
      return buildQimen(d, method);
    } catch {
      return null;
    }
  }, [when, method]);
  const rels = useMemo(() => (chart ? qimenRelations(chart, question, target) : []), [chart, question, target]);
  const usePalaces = useMemo(() => new Set(rels.filter((r) => r.title.startsWith('用神')).flatMap((r) => r.keys.map((k) => k.split(':')[2]))), [rels]);

  const show = (kind: string, term: string, p: QPalace) => {
    if (!chart) return;
    let h: Hint | null = null;
    const state = kind === 'door' ? p.doorState : kind === 'star' ? p.starState : undefined;
    const stateLine = state && STATES[state] ? [`此时${state}：${STATES[state]}`] : [];
    if (kind === 'door' && DOORS[term]) h = { title: term, lines: [DOORS[term], ...stateLine] };
    if (kind === 'star' && STARS[term]) h = { title: term, lines: [STARS[term], ...stateLine] };
    if (kind === 'god' && GODS[term]) h = { title: term, lines: [GODS[term]] };
    if (kind === 'tian' && STEMS[term]) h = { title: `天盘${term}`, lines: [STEMS[term], `天盘是此时转到这一宫的干，代表动的、外来的一方（客）。`] };
    if (kind === 'di' && STEMS[term]) h = { title: `地盘${term}`, lines: [STEMS[term], `地盘是这一宫本来的干，代表静的、原有的一方（主）。`] };
    if (kind === 'palace') h = { title: gong(p.name), lines: [PALACE_INFO[p.name], palaceSummary(chart, p)] };
    if (h) setHint(withRelated({ ...h, keys: [`qm:palace:${p.name}`] }, rels));
  };

  return (
    <div className="page">
      <h1 className="tool-title">奇门</h1>

      <div className="qm-controls">
        <div className="qm-when">
          <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
          <button type="button" className="btn" onClick={() => setWhen(toInput(new Date()))}>现在</button>
        </div>
        <div className="qm-selects">
          <label>
            <span>问什么</span>
            <select value={question} onChange={(e) => { setQuestion(e.target.value as Q); setHint(null); }}>
              {(Object.keys(QUESTIONS) as Q[]).map((q) => <option key={q} value={q}>{QUESTIONS[q].label}</option>)}
            </select>
          </label>
          <label>
            <span>起局</span>
            <select value={method} onChange={(e) => setMethod(e.target.value as Method)}>
              {(Object.keys(METHOD_LABELS) as Method[]).map((m) => <option key={m} value={m}>{METHOD_LABELS[m]}</option>)}
            </select>
          </label>
        </div>
        {question === 'love' && (
          <div className="seg small">
            {([['male', '问男方（庚）'], ['female', '问女方（乙）'], ['same', '同性（六合）']] as [Target, string][]).map(([t, l]) => (
              <button type="button" key={t} className={target === t ? 'on' : ''} onClick={() => setTarget(t)}>{l}</button>
            ))}
          </div>
        )}
      </div>

      {!chart ? (
        <p className="hint">这个时间排不出盘，检查一下日期。</p>
      ) : (
        <div className="two-col">
          <div className="main-col">
          <p className="qm-info">
            {chart.pillars.join(' ')}　{chart.jieqi}{chart.yuan} {chart.yinYang}遁{chart.ju}局（{chart.method}）
            <br />
            值符{chart.zhiFu}落{gong(chart.zhiFuPalace)}　值使{chart.zhiShi}落{gong(chart.zhiShiPalace)}　旬空{chart.kong.zhi.join('')}　马星{chart.ma.zhi}
          </p>
          <div className="qm-grid">
            {chart.palaces.map((p) => (
              <div key={p.name} className={`qm-cell${usePalaces.has(p.name) ? ' use' : ''}`}>
                <button type="button" className="qm-gong" onClick={() => show('palace', p.name, p)}>
                  {gong(p.name)}<small>{p.num}</small>
                  {chart.kong.palaces.includes(p.name) && <em className="tag">空</em>}
                  {chart.ma.palace === p.name && <em className="tag">马</em>}
                </button>
                <span className="qm-body">
                <span className="qm-left">
                {p.god && <button type="button" className="qm-god" onClick={() => show('god', p.god, p)}>{p.god}</button>}
                <button type="button" className="qm-star" onClick={() => show('star', p.star, p)}>{p.star}{p.starState && <small>{p.starState}</small>}</button>
                {p.door && <button type="button" className="qm-door" onClick={() => show('door', p.door, p)}>{p.door}{p.doorState && <small>{p.doorState}</small>}</button>}
                </span>
                <span className="qm-stems">
                  <button type="button" onClick={() => show('tian', p.tian, p)}>{p.tian}</button>
                  <button type="button" className="di" onClick={() => show('di', p.di, p)}>{p.di}</button>
                </span>
                </span>
              </div>
            ))}
          </div>
          <p className="hint-tip">点宫里的字看解释；描边的宫是「{QUESTIONS[question].label}」的用神。</p>
          {!wide && <RelationList items={rels} />}
          </div>
          <aside className="side">
            <HintCard hint={hint} onClose={closeHint} />
            {wide && <RelationList items={rels} />}
          </aside>
        </div>
      )}
    </div>
  );
}
