// 一年十二格流月里，今天落在第几格；不在这一年里返回 -1。starts 是每格的起始日 M/D，从年初往后排，跨年的几格算下一年。
export function currentMonthIndex(starts: string[], year: number, now: Date = new Date()): number {
  let y = year;
  let prev = 0;
  const dates = starts.map((s) => {
    const [m, d] = s.split('/').map(Number);
    if (m < prev) y += 1;
    prev = m;
    return new Date(y, m - 1, d).getTime();
  });
  const t = now.getTime();
  let k = -1;
  dates.forEach((x, i) => {
    if (x <= t) k = i;
  });
  return k === dates.length - 1 && t - dates[k] > 32 * 86_400_000 ? -1 : k;
}

// 公历年对应的干支（立春后）。
export function yearGanZhi(year: number): string {
  return '甲乙丙丁戊己庚辛壬癸'[(((year - 4) % 10) + 10) % 10] + '子丑寅卯辰巳午未申酉戌亥'[(((year - 4) % 12) + 12) % 12];
}
