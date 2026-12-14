import { useCallback, useState } from 'react';

// 记在本机的小偏好（上次看的是哪套盘、最近看过谁），换命主、重开 app 都还在。
export function readPref<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}
export function writePref(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 存不进就算了，只影响下次打开时的默认值
  }
}

// allowed 用来挡掉旧版本留下的、现在已经没有的选项。
export function usePersist<T extends string>(key: string, allowed: readonly T[]): [T, (v: T) => void] {
  const [v, setV] = useState<T>(() => {
    const x = readPref<T>(key, allowed[0]);
    return allowed.includes(x) ? x : allowed[0];
  });
  const set = useCallback((next: T) => {
    setV(next);
    writePref(key, next);
  }, [key]);
  return [v, set];
}
