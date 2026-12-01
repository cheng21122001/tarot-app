import { Component, type ReactNode } from 'react';
import { Iztrolabe } from 'react-iztro';
import type { ZiweiInput } from '../ziwei/input';
import './ziwei.css';

// react-iztro 体积大，这个组件由 ClientPage 懒加载。
export default function ZiweiView({ input }: { input: ZiweiInput }) {
  return (
    <div className="ziwei-wrap">
      <Boundary key={JSON.stringify(input)}>
        <Iztrolabe width="100%" lang="zh-CN" horoscopeDate={new Date()} {...input} />
      </Boundary>
    </div>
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
