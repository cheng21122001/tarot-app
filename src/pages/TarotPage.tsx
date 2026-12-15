import { useCallback, useEffect, useMemo, useState } from 'react';
import { cardImageUrl, getCard, GROUP_LABELS, searchCards } from '../cards/deck';
import { HintCard } from '../components/HintCard';
import { RelationList } from '../components/RelationList';
import { withRelated, type Hint } from '../hints/resolve';
import { correspondence } from '../tarot/correspond';
import { COURT_INFO, MEANINGS, NUMBER_INFO, SUIT_INFO } from '../tarot/meanings';
import { drawRest } from '../tarot/draw';
import { tarotRelations, type Drawn } from '../tarot/relations';
import { customSpread, SPREADS, type Spread } from '../tarot/spreads';
import { useWide } from '../lib/useMedia';
import './tarot.css';

// 这一副牌只在本机这个标签页里保留，刷新不丢，关掉就清；不存云端。
const STORE = 'guan-tarot';
interface State {
  spreadId: string;
  draws: (Drawn | null)[];
}
const spreadOf = (id: string): Spread => SPREADS.find((s) => s.id === id) ?? customSpread(Number(id.split('-')[1]) || 3);
function load(): State {
  try {
    const s = JSON.parse(sessionStorage.getItem(STORE) ?? '') as State;
    if (s && Array.isArray(s.draws)) return s;
  } catch {
    // ignore
  }
  return { spreadId: 'three', draws: [null, null, null] };
}

export function TarotPage() {
  const [state, setState] = useState<State>(load);
  const [picking, setPicking] = useState<number | null>(null);
  const [hint, setHint] = useState<Hint | null>(null);
  const wide = useWide();
  const spread = spreadOf(state.spreadId);
  const rels = useMemo(() => tarotRelations(spread, state.draws), [state]);
  useEffect(() => sessionStorage.setItem(STORE, JSON.stringify(state)), [state]);

  const setSpread = (s: Spread) => {
    setHint(null);
    setState((cur) => ({ spreadId: s.id, draws: s.positions.map((_, i) => cur.draws[i] ?? null) }));
  };
  const setDraw = (i: number, d: Drawn | null) => setState((cur) => ({ ...cur, draws: cur.draws.map((x, k) => (k === i ? d : x)) }));
  const closeHint = useCallback(() => setHint(null), []);
  const showCard = (i: number) => {
    const d = state.draws[i];
    if (!d) return;
    const c = getCard(d.id);
    const p = spread.positions[i];
    const [up, down] = MEANINGS[d.id];
    const n = Number(d.id.slice(-2));
    const extra = (c.group === 'major' ? `大阿卡纳第 ${n} 张。` : `${GROUP_LABELS[c.group]}（${SUIT_INFO[c.group].el}）：${SUIT_INFO[c.group].area}。${n <= 10 ? `数字 ${n}：${NUMBER_INFO[n]}。` : `${COURT_INFO[n]}。`}`) + correspondence(d.id);
    setHint(
      withRelated(
        {
          title: `${c.nameZh}${d.reversed ? ' · 逆位' : ' · 正位'}`,
          lines: [d.reversed ? down : up, `在「${p?.name ?? `第${i + 1}张`}」${p?.desc ? `：${p.desc}` : ''}`, extra, `${d.reversed ? '正位' : '逆位'}时：${d.reversed ? up : down}`],
          keys: [`tr:${i}`],
        },
        rels,
      ),
    );
  };

  return (
    <div className="page">
      <h1 className="tool-title">塔罗</h1>

      <div className="seg spread-tabs">
        {SPREADS.map((s) => (
          <button type="button" key={s.id} className={spread.id === s.id ? 'on' : ''} onClick={() => setSpread(s)}>{s.name}</button>
        ))}
        <button type="button" className={spread.id.startsWith('custom') ? 'on' : ''} onClick={() => setSpread(customSpread(spread.positions.length))}>自定</button>
      </div>
      {spread.id.startsWith('custom') && (
        <label className="inline-field custom-n">
          <span>张数</span>
          <select value={spread.positions.length} onChange={(e) => setSpread(customSpread(Number(e.target.value)))}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
        </label>
      )}
      <div className="two-col">
      <div className="main-col">
      <div className="tarot-bar">
        <p className="hint-tip">点空位选牌；点牌看牌义和牵连。</p>
        {state.draws.some((d) => !d) && <button type="button" className="btn" onClick={() => { setHint(null); setState((cur) => ({ ...cur, draws: drawRest(cur.draws) })); }}>{state.draws.some(Boolean) ? '抽完剩下的' : '随机抽牌'}</button>}
      </div>

      <ol className="slots">
        {spread.positions.map((p, i) => {
          const d = state.draws[i];
          return (
            <li key={i}>
              <button type="button" className="slot" onClick={() => (d ? showCard(i) : setPicking(i))} aria-label={d ? getCard(d.id).nameZh : `选「${p.name}」的牌`}>
                {d ? <img src={cardImageUrl(d.id)} alt={getCard(d.id).nameZh} className={d.reversed ? 'reversed' : ''} /> : <span className="slot-empty">＋</span>}
              </button>
              <span className="slot-name">{p.name}</span>
              {d && (
                <span className="slot-actions">
                  <button type="button" className="link" onClick={() => setDraw(i, { ...d, reversed: !d.reversed })}>{d.reversed ? '逆位' : '正位'}</button>
                  <button type="button" className="link" onClick={() => setPicking(i)}>换</button>
                </span>
              )}
            </li>
          );
        })}
      </ol>

      {state.draws.some(Boolean) && (
        <button type="button" className="link" onClick={() => { setHint(null); setState({ ...state, draws: spread.positions.map(() => null) }); }}>清空</button>
      )}

      {!wide && <RelationList items={rels} />}
      </div>
      <aside className="side">
        <HintCard hint={hint} onClose={closeHint} />
        {wide && <RelationList items={rels} />}
      </aside>
      </div>

      {picking !== null && (
        <CardPicker
          title={spread.positions[picking]?.name ?? ''}
          taken={state.draws.filter((x, k): x is Drawn => Boolean(x) && k !== picking).map((x) => x.id)}
          onPick={(d) => {
            setDraw(picking, d);
            setPicking(null);
          }}
          onClose={() => setPicking(null)}
        />
      )}
    </div>
  );
}

function CardPicker({ title, taken, onPick, onClose }: { title: string; taken: string[]; onPick: (d: Drawn) => void; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [reversed, setReversed] = useState(false);
  const cards = searchCards(query);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <strong>「{title}」抽到的牌</strong>
          <button type="button" className="link" onClick={onClose}>取消</button>
        </div>
        <div className="sheet-body">
          <div className="picker-tools">
            <input type="search" placeholder="搜牌名，如 圣杯三、塔、cups 3" value={query} onChange={(e) => setQuery(e.target.value)} />
            <div className="seg small">
              <button type="button" className={!reversed ? 'on' : ''} onClick={() => setReversed(false)}>正位</button>
              <button type="button" className={reversed ? 'on' : ''} onClick={() => setReversed(true)}>逆位</button>
            </div>
          </div>
          <ul className="picker-grid">
            {cards.map((c) => (
              <li key={c.id}>
                <button type="button" disabled={taken.includes(c.id)} onClick={() => onPick({ id: c.id, reversed })}>
                  <img src={cardImageUrl(c.id)} alt="" loading="lazy" className={reversed ? 'reversed' : ''} />
                  <span>{c.nameZh}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
