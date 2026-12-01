import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { buildChart } from '../bazi/chart';
import { BirthEditor } from '../components/BirthEditor';
import { ChartView } from '../components/ChartView';
import { HintCard } from '../components/HintCard';
import { PageBar } from '../components/PageBar';
import { VedicView } from '../components/VedicView';
import { isClientBlank, type Client } from '../domain/types';
import { monthRelations } from '../bazi/months';
import { baziRelations } from '../bazi/relations';
import { SIGNS } from '../vedic/chart';
import { sunMonths } from '../vedic/months';
import { vedicRelations } from '../vedic/relations';
import { RelationList } from '../components/RelationList';
import { baziPlain, vedicPlain } from '../summary/plain';
import { lookup, withRelated, type Hint } from '../hints/resolve';
import { useAutosave } from '../lib/useAutosave';
import { buildVedicChart } from '../vedic/chart';
import { toZiweiInput } from '../ziwei/input';

const ZiweiView = lazy(() => import('../components/ZiweiView'));
type View = 'bazi' | 'vedic' | 'ziwei';
const VIEW_LABELS: Record<View, string> = { bazi: '八字', vedic: '吠陀占星', ziwei: '紫微' };

export function ClientPage(props: {
  initial: Client;
  onSave: (c: Client) => void;
  onDelete: () => void;
  onHome: () => void;
  others: Client[];
  onCompat: (otherId: string) => void;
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
  // 性格概括草稿：生成要用 iztro，懒加载，免得拖慢首屏。
  const [draft, setDraft] = useState('');
  useEffect(() => {
    if (!chart) return;
    let alive = true;
    void import('../summary/generate').then((m) => alive && setDraft(m.draftSummary({ bazi: chart, ziwei, vedic })));
    return () => {
      alive = false;
    };
  }, [birthKey, Boolean(chart)]);
  const mine = (c.summary ?? '').trim() !== '';
  const regenerate = () => {
    if (window.confirm('按盘面重新生成会替换掉你改过的性格概括，确定吗？')) change({ summary: '' });
  };
  const [view, setView] = useState<View>('bazi');
  const [pickingCompat, setPickingCompat] = useState(false);
  const [hint, setHint] = useState<Hint | null>(null);
  const closeHint = useCallback(() => setHint(null), []);
  // 八字、吠陀盘上可点的字带 data-hint，点到就查解释。
  const onChartClick = (e: React.MouseEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-hint]');
    const spec = el?.dataset.hint;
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
    const h = spec ? withRelated(lookup(spec), rels) : null;
    if (h) setHint(h);
  };
  // 出生信息已经能排盘的默认收起表单，新建或信息不全时展开。
  const [editing, setEditing] = useState(() => !buildChart(props.initial.birth, 2000) || !props.initial.name.trim());
  const remove = useCallback(() => {
    if (!window.confirm(`删除命主「${c.name || '未填称呼'}」？手机和电脑上都会消失，不能恢复。`)) return;
    discard();
    props.onDelete();
  }, [c.name, discard, props]);

  return (
    <div className="page">
      <PageBar crumbs={[{ label: '命主', onClick: props.onHome }]} status={isClientBlank(c) ? null : status} />

      {editing ? (
        <section className="block">
          <label className="field">
            <span>称呼</span>
            <input value={c.name} placeholder="怎么称呼" onChange={(e) => change({ name: e.target.value })} />
          </label>
          <BirthEditor birth={c.birth} onChange={(birth) => change({ birth })} />
          <label className="field">
            <span>备注（只有你看得到）</span>
            <textarea rows={2} placeholder="职业、近况、上次聊到的事" value={c.note} onChange={(e) => change({ note: e.target.value })} />
          </label>
          {chart && c.name.trim() && <button type="button" className="btn" onClick={() => setEditing(false)}>完成</button>}
        </section>
      ) : (
        <header className="client-head">
          <h1>{c.name}</h1>
          <p>
            {chart?.solarText.replace('公历 ', '')}出生，{chart?.genderText}
            <br />
            {chart?.lunarText}
          </p>
          {c.birth.place && <p className="place">出生地：{c.birth.place.name || '手填坐标'}</p>}
          {c.note.trim() && <p className="note">{c.note.trim()}</p>}
          <div className="client-actions">
            <button type="button" className="link" onClick={() => setEditing(true)}>修改资料</button>
            {props.others.length > 0 && <button type="button" className="link" onClick={() => setPickingCompat(true)}>和别人合盘</button>}
          </div>
        </header>
      )}

      {chart && !editing && (
        <section className="block summary-block">
          <h2>
            性格概括
            <small>{mine ? '你的版本' : '按盘面生成的草稿，改了就存成你的版本'}</small>
          </h2>
          <textarea className="summary-text" value={mine ? c.summary : draft} placeholder="正在按盘面生成…" onChange={(e) => change({ summary: e.target.value })} />
          {mine && <button type="button" className="link" onClick={regenerate}>按盘面重新生成</button>}
        </section>
      )}

      {chart && (
        <div className="seg system-tabs">
          {(['bazi', 'vedic', 'ziwei'] as const).map((s) => (
            <button type="button" key={s} className={view === s ? 'on' : ''} onClick={() => { setView(s); setHint(null); }}>{VIEW_LABELS[s]}</button>
          ))}
        </div>
      )}
      {chart && (
        <div className="year-switch">
          <button type="button" className="btn" aria-label="上一年" onClick={() => { setYear(year - 1); setHint(null); }}>‹</button>
          <span className="year-label">
            <strong>{year}</strong> 年流年
          </span>
          <button type="button" className="btn" aria-label="下一年" onClick={() => { setYear(year + 1); setHint(null); }}>›</button>
          {year !== thisYear && <button type="button" className="link" onClick={() => { setYear(thisYear); setHint(null); }}>回到今年</button>}
        </div>
      )}
      {chart && <p className="hint-tip">点盘上的字，下面会出解释。</p>}

      {chart && view === 'ziwei' ? (
        ziwei ? (
          <Suspense fallback={<p className="hint">载入紫微盘…</p>}>
            <ZiweiView input={ziwei} horoscopeDate={horoDate} onHint={setHint} />
          </Suspense>
        ) : (
          <p className="hint">
            紫微要用出生时辰来排命宫。
            <button type="button" className="link" onClick={() => setEditing(true)}>去填出生时间</button>
          </p>
        )
      ) : chart && view === 'vedic' ? (
        vedic ? (
          <>
            <section className="block chart-block" onClick={onChartClick}>
              <VedicView chart={vedic} showYear />
            </section>
            <RelationList items={vedicRels} plain={vedicPlain(vedic)} />
          </>
        ) : (
          <p className="hint">
            吠陀星盘要用出生地来定上升和宫位。
            <button type="button" className="link" onClick={() => setEditing(true)}>去填出生地</button>
          </p>
        )
      ) : chart ? (
        <>
          <section className="block chart-block" onClick={onChartClick}>
            <ChartView chart={chart} showYear />
          </section>
          <RelationList items={baziRels} plain={baziPlain(chart)} />
        </>
      ) : (
        <p className="hint">{c.birth.date.replace(/-/g, '') ? '这个日期不存在，请检查（农历注意闰月和小月）。' : '填好出生日期，这里会自动排出命盘。'}</p>
      )}

      {!isClientBlank(c) && (
        <button type="button" className="link danger" onClick={remove}>删除这位命主</button>
      )}
      <HintCard hint={hint} onClose={closeHint} />
      {pickingCompat && (
        <div className="modal-backdrop" onClick={() => setPickingCompat(false)}>
          <div className="modal sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-head">
              <strong>和谁合盘</strong>
              <button type="button" className="link" onClick={() => setPickingCompat(false)}>取消</button>
            </div>
            <div className="sheet-body">
              <ul className="rows">
                {props.others.map((o) => (
                  <li key={o.id}>
                    <button type="button" className="row" onClick={() => props.onCompat(o.id)}>
                      <span className="row-title kai">{o.name || '未填称呼'}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
