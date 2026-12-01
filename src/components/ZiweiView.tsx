import { Component, useMemo, type ReactNode } from 'react';
import { Iztrolabe } from 'react-iztro';
import { withRelated, ziweiLookup, type Hint } from '../hints/resolve';
import { ziweiRelations } from '../ziwei/relations';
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
      <RelationList items={rels} />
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
