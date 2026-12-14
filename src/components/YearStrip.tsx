import { useCenterNow } from '../lib/useCenterNow';
import { yearGanZhi } from '../lib/months';
import { Gz } from './Gz';

const THIS_YEAR = new Date().getFullYear();

// 流年一排：从出生那年排到一百岁，点哪年看哪年。三套盘共用，选的年份一起走。八字、紫微用虚岁，吠陀用周岁（realAge）。
export function YearStrip({ year, birthYear, realAge = false, onPick }: { year: number; birthYear: number; realAge?: boolean; onPick: (y: number) => void }) {
  const ref = useCenterNow<HTMLDivElement>(year);
  const first = Math.min(birthYear, year);
  const last = Math.max(birthYear + 99, year);
  return (
    <>
      <h3 className="chart-h">
        流年
        {year !== THIS_YEAR && <button type="button" className="link" onClick={() => onPick(THIS_YEAR)}>回到今年</button>}
      </h3>
      <div className="dayun years" data-hscroll ref={ref}>
        {Array.from({ length: last - first + 1 }, (_, i) => first + i).map((y) => (
          <button type="button" key={y} className={y === year ? 'now' : y === THIS_YEAR ? 'today' : ''} aria-pressed={y === year} onClick={() => onPick(y)}>
            <small>{y}</small>
            <Gz text={yearGanZhi(y)} className="g" />
            <small>{y - birthYear + (realAge ? 0 : 1)}岁</small>
          </button>
        ))}
      </div>
    </>
  );
}
