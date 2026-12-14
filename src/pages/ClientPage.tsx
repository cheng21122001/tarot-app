import { lazy, Suspense, useCallback, useMemo, useRef, useState } from 'react';
import { birthSolar, buildChart } from '../bazi/chart';
import { BirthEditor } from '../components/BirthEditor';
import { ClientPicker } from '../components/ClientPicker';
import { ChartView, LuckView } from '../components/ChartView';
import { HintCard } from '../components/HintCard';
import { PageBar } from '../components/PageBar';
import { VedicLuckView, VedicView } from '../components/VedicView';
import { isClientBlank, type Client } from '../domain/types';
import { monthRelations } from '../bazi/months';
import { baziRelations } from '../bazi/relations';
import { SIGNS } from '../vedic/chart';
import { sunMonths } from '../vedic/months';
import { vedicLookup } from '../vedic/hint';
import { vedicRelations } from '../vedic/relations';
import { RelationList } from '../components/RelationList';
import { lookup, withRelated, type Hint } from '../hints/resolve';
import { useAutosave } from '../lib/useAutosave';
import { usePersist } from '../lib/usePersist';
import { useWide } from '../lib/useMedia';
import { buildVedicChart } from '../vedic/chart';
import { toZiweiInput } from '../ziwei/input';

const ZiweiView = lazy(() => import('../components/ZiweiView'));
const VIEWS = ['bazi', 'vedic', 'ziwei'] as const;
type View = (typeof VIEWS)[number];
const VIEW_LABELS: Record<View, string> = { bazi: '八字', vedic: '吠陀', ziwei: '紫微' };
// 每套盘分三块看，手机上一次一块；宽屏的要点常驻右栏，只剩前两块。
const PARTS = ['natal', 'luck', 'points'] as const;
type Part = (typeof PARTS)[number];
const PART_LABELS: Record<Part, string> = { natal: '本命', luck: '岁运', points: '要点' };

export function ClientPage(props: {
  initial: Client;
  onSave: (c: Client) => void;
  onDelete: () => void;
  onHome: () => void;
  others: Client[];
  onCompat: (otherId: string) => void;
  onOpen: (id: string) => void;
}) {
  const { value: c, change, discard, status } = useAutosave(props.initial, props.onSave, isClientBlank);
  // 看哪一年的流年；三套盘一起跟着这个年份走。
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const chart = buildChart(c.birth, year);
  const birthKey = JSON.stringify(c.birth);
  const vedic = useMemo(() => buildVedicChart(c.birth, year), [birthKey, year]);
  const ziwei = useMemo(() => toZiweiInput(c.birth), [birthKey]);
  // 紫微的运限日期：今年用今天，别的年份用那一年的同月同日。
  const horoDate = useMemo(() => {
    const now = new Date();
    return year === thisYear ? now : new Date(year, now.getMonth(), Math.min(now.getDate(), 28));
  }, [year]);
  const baziRels = useMemo(() => (chart ? baziRelations(chart) : []), [birthKey, Boolean(chart), year]);
  const vedicRels = useMemo(() => (vedic ? vedicRelations(vedic) : []), [vedic]);
  const wide = useWide();
  const [view, setView] = usePersist<View>('guan-view', VIEWS);
  const [savedPart, setPart] = usePersist<Part>('guan-part', PARTS);
  const part: Part = wide && savedPart === 'points' ? 'natal' : savedPart;
  const [picking, setPicking] = useState<'compat' | 'switch' | null>(null);
  // 换盘、换块时，如果已经往下滚过，就回到这一块的开头。
  const top = useRef<HTMLDivElement>(null);
  const show = (next: () => void) => {
    next();
    setHint(null);
    const y = (top.current?.getBoundingClientRect().top ?? 0) + window.scrollY - 48;
    if (window.scrollY > y) window.scrollTo(0, y);
  };
  const [hint, setHint] = useState<Hint | null>(null);
  const closeHint = useCallback(() => setHint(null), []);
  const pickYear = useCallback((y: number) => {
    setYear(y);
    setHint(null);
  }, []);
  // 八字、吠陀盘上可点的字带 data-hint，点到就查解释。
  const onChartClick = (e: React.MouseEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-hint]');
    const spec = el?.dataset.hint;
    // 大运：先点是选中，把年份带过去；已经选中的再点一下看解释。
    if (el?.dataset.year && !el.classList.contains('now')) {
      pickYear(Number(el.dataset.year));
      return;
    }
    // 流月的牵连按这个月现算，不在全盘要点里。
    const yue = spec?.startsWith('bz-yue|') && chart ? chart.liuYue.find((m) => m.ganZhi === spec.split('|')[1]) : undefined;
    const rels = yue && chart ? monthRelations(chart, yue) : view === 'bazi' ? baziRels : view === 'vedic' ? vedicRels : [];
    if (spec?.startsWith('vd-sunmonth|') && vedic) {
      const m = sunMonths(vedic)[Number(spec.split('|')[1])];
      if (m) {
        const [first, ...rest] = m.relations;
        setHint({ title: `太阳${SIGNS[m.sign]}月（${m.start}起）`, lines: [first.text], related: rest });
      }
      return;
    }
    const h = spec ? withRelated((spec.startsWith('vd-') && vedic ? vedicLookup(vedic, spec) : null) ?? lookup(spec), rels) : null;
    if (h) setHint(h);
  };
  // 出生信息已经能排盘的默认收起表单，新建或信息不全时展开。
  const [editing, setEditing] = useState(() => !buildChart(props.initial.birth, 2000) || !props.initial.name.trim());
  const remove = useCallback(() => {
    if (!window.confirm(`删除命主「${c.name || '未填称呼'}」？手机和电脑上都会消失，不能恢复。`)) return;
    discard();
    props.onDelete();
  }, [c.name, discard, props]);

  const toEdit = (text: string, action: string) => (
    <p className="hint">
      {text}
      <button type="button" className="link" onClick={() => { setEditing(true); window.scrollTo(0, 0); }}>{action}</button>
    </p>
  );
  const body = (p: Part) => {
    if (!chart) return null;
    if (view === 'ziwei') {
      if (!ziwei) return p === 'points' && wide ? null : toEdit('紫微要用出生时辰来排命宫。', '去填出生时间');
      return (
        <Suspense fallback={<p className="hint">载入紫微盘…</p>}>
          <ZiweiView input={ziwei} horoscopeDate={horoDate} part={p} onHint={setHint} onYear={pickYear} />
        </Suspense>
      );
    }
    if (view === 'vedic' && !vedic) return p === 'points' && wide ? null : toEdit('吠陀星盘要用出生地来定上升和宫位。', '去填出生地');
    if (p === 'points') return <RelationList items={view === 'vedic' ? vedicRels : baziRels} note={view === 'bazi' ? `含 ${year} 年大运流年` : undefined} />;
    return (
      <section className="block chart-block" onClick={onChartClick}>
        {view === 'vedic' && vedic
          ? p === 'natal' ? <VedicView chart={vedic} /> : <VedicLuckView chart={vedic} onYear={pickYear} />
          : p === 'natal' ? <ChartView chart={chart} /> : <LuckView chart={chart} birthYear={birthSolar(c.birth)?.y ?? year} onYear={pickYear} />}
      </section>
    );
  };

  return (
    <div className="page client">
      <PageBar crumbs={[{ label: '命主', onClick: props.onHome }]} status={isClientBlank(c) ? null : status}>
        {props.others.length > 0 && <button type="button" className="bar-btn narrow-only" onClick={() => setPicking('switch')}>换一位</button>}
      </PageBar>

      {editing ? (
        <section className="block edit-form">
          <label className="field">
            <span>称呼</span>
            <input value={c.name} placeholder="怎么称呼" onChange={(e) => change({ name: e.target.value })} />
          </label>
          <BirthEditor birth={c.birth} onChange={(birth) => change({ birth })} />
          <label className="field">
            <span>备注（只有你看得到）</span>
            <textarea rows={2} placeholder="职业、近况、上次聊到的事" value={c.note} onChange={(e) => change({ note: e.target.value })} />
          </label>
          <div className="edit-actions">
            {chart && c.name.trim() && <button type="button" className="btn" onClick={() => setEditing(false)}>完成</button>}
            {!isClientBlank(c) && <button type="button" className="link danger" onClick={remove}>删除这位命主</button>}
          </div>
        </section>
      ) : (
        <header className="client-head">
          <div className="client-title">
            <h1>{c.name}</h1>
            <div className="client-actions">
              <button type="button" className="link" onClick={() => setEditing(true)}>改资料</button>
              {props.others.length > 0 && <button type="button" className="link" onClick={() => setPicking('compat')}>合盘</button>}
            </div>
          </div>
          <p>
            <span>{chart?.genderText}</span>
            <span>{chart?.solarText.replace('公历 ', '')}</span>
            <span>{chart?.lunarText}</span>
            {c.birth.place && <span>{c.birth.place.name || '手填坐标'}</span>}
          </p>
          {c.note.trim() && <p className="note">{c.note.trim()}</p>}
        </header>
      )}

      {chart ? (
        <>
          <div ref={top} />
          <div className="view-bar">
            <div className="seg system-tabs">
              {VIEWS.map((v) => (
                <button type="button" key={v} className={view === v ? 'on' : ''} aria-pressed={view === v} onClick={() => show(() => setView(v))}>{VIEW_LABELS[v]}</button>
              ))}
            </div>
            <div className="part-tabs">
              {PARTS.filter((p) => !wide || p !== 'points').map((p) => (
                <button type="button" key={p} className={part === p ? 'on' : ''} aria-pressed={part === p} onClick={() => show(() => setPart(p))}>{PART_LABELS[p]}</button>
              ))}
            </div>
          </div>
          <div className="two-col">
            <div className="main-col">{body(part)}</div>
            <aside className="side">
              <HintCard hint={hint} onClose={closeHint} />
              {wide && body('points')}
            </aside>
          </div>
        </>
      ) : (
        <p className="hint">{c.birth.date.replace(/-/g, '') ? '这个日期不存在，请检查（农历注意闰月和小月）。' : '填好出生日期，这里会自动排出命盘。'}</p>
      )}

      {picking && (
        <ClientPicker
          title={picking === 'compat' ? '和谁合盘' : '换一位命主'}
          clients={props.others}
          onPick={(id) => (picking === 'compat' ? props.onCompat(id) : props.onOpen(id))}
          onClose={() => setPicking(null)}
        />
      )}
    </div>
  );
}
