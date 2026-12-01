import { wxKey } from '../bazi/chart';

// 干支字按五行上色。hint 给盘上可点的字用，格式见 hints/resolve.ts。
export function Gz({ text, className = '', hint }: { text: string; className?: string; hint?: string }) {
  return (
    <span className={`gz ${className}`} data-hint={hint}>
      {[...text].map((ch, i) => (
        <span key={i} className={wxKey(ch) ? `wx-${wxKey(ch)}` : undefined}>{ch}</span>
      ))}
    </span>
  );
}
