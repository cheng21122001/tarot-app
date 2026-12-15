import { useMemo, useState } from 'react';
import { buildChart } from '../bazi/chart';
import { baziCompat, vedicCompat, ziweiCompat, type Person } from '../compat/relations';
import { Gz } from '../components/Gz';
import { RelationItems } from '../components/HintCard';
import { PageBar } from '../components/PageBar';
import type { Client } from '../domain/types';
import { buildVedicChart } from '../vedic/chart';
import { toZiweiInput } from '../ziwei/input';

type View = 'bazi' | 'ziwei' | 'vedic';
const LABELS: Record<View, string> = { bazi: '八字', ziwei: '紫微', vedic: '吠陀' };

// 合盘：两位命主的盘之间的牵连。由 App 懒加载（紫微合盘要用 iztro）。
export default function CompatPage({ a, b, onBack }: { a: Client; b: Client; onBack: () => void }) {
  const year = new Date().getFullYear();
  const pa: Person = { name: a.name || '甲', gender: a.birth.gender };
  const pb: Person = { name: b.name || '乙', gender: b.birth.gender };
  const [ca, cb] = [buildChart(a.birth, year), buildChart(b.birth, year)];
  const [za, zb] = [toZiweiInput(a.birth), toZiweiInput(b.birth)];
  const [va, vb] = useMemo(() => [buildVedicChart(a.birth, year), buildVedicChart(b.birth, year)], [a.birth, b.birth]);
  const can: Record<View, boolean> = { bazi: Boolean(ca && cb), ziwei: Boolean(za && zb), vedic: Boolean(va && vb) };
  const [view, setView] = useState<View>('bazi');

  const items = useMemo(() => {
    try {
      if (view === 'bazi' && ca && cb) return baziCompat(ca, cb, pa, pb);
      if (view === 'ziwei' && za && zb) return ziweiCompat(za, zb, pa, pb);
      if (view === 'vedic' && va && vb) return vedicCompat(va, vb, pa, pb);
    } catch {
      // 农历日期不合法等，排不出就不列
    }
    return [];
  }, [view, a, b]);

  const missing: Record<View, string> = {
    bazi: '有一位的出生日期没填完。',
    ziwei: '紫微合盘要两位都有出生时间。',
    vedic: '吠陀合盘要两位都填了出生地。',
  };

  return (
    <div className="page compat">
      <PageBar crumbs={[{ label: pa.name, onClick: onBack }]} status={null} />
      <h1 className="tool-title">{pa.name} × {pb.name}</h1>
      {ca && cb && (
        <div className="compat-pillars">
          {[[pa, ca], [pb, cb]].map(([p, c]) => (
            <div key={(p as Person).name}>
              <span className="kai">{(p as Person).name}</span>
              <span className="row-gz">{(c as NonNullable<typeof ca>).pillars.map((x) => <Gz key={x.label} text={x.gan + x.zhi} />)}</span>
            </div>
          ))}
        </div>
      )}

      <div className="system-tabs">
        {(Object.keys(LABELS) as View[]).map((v) => (
          <button type="button" key={v} className={view === v ? 'on' : ''} onClick={() => setView(v)}>{LABELS[v]}</button>
        ))}
      </div>

      {can[view] ? (
        <section className="block rel-block">
          <RelationItems key={view} items={items} open />
        </section>
      ) : (
        <p className="hint">{missing[view]}</p>
      )}
    </div>
  );
}
