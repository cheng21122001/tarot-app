import { yearGanZhi } from '../lib/months';
import { PeriodGrid } from './PeriodGrid';

const THIS_YEAR = new Date().getFullYear();

// 紫微、吠陀用的流年格子：列出当前大限或大运里的每一年。八字另带十神和小运，在 ChartView 里。
export function YearGrid({ from, to, year, birthYear, realAge = false, note, mainOf = yearGanZhi, onPick }: { from: number; to: number; year: number; birthYear: number; realAge?: boolean; note?: string; mainOf?: (y: number) => string; onPick: (y: number) => void }) {
  const years = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  return (
    <PeriodGrid
      title="流年"
      extra={note || year !== THIS_YEAR ? <>{note}{note && year !== THIS_YEAR ? '　' : ''}{year !== THIS_YEAR && <button type="button" className="link" onClick={() => onPick(THIS_YEAR)}>回到今年</button>}</> : undefined}
      cols={10}
      items={years.map((y) => ({ key: y, top: [`${y - birthYear + (realAge ? 0 : 1)}岁`, String(y)], main: mainOf(y), on: y === year, today: y === THIS_YEAR }))}
      onPick={(i) => onPick(years[i])}
    />
  );
}
