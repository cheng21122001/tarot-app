import { useLayoutEffect, useRef } from 'react';

// 横向滚动的一排（大运、流年）：把当前那格滚到中间，不动整页。
export function useCenterNow<T extends HTMLElement>(dep: unknown) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const box = ref.current;
    const el = box?.querySelector<HTMLElement>('.now');
    if (!box || !el) return;
    const b = box.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    box.scrollLeft += r.left - b.left - (b.width - r.width) / 2;
  }, [dep]);
  return ref;
}
