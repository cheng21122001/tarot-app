import { Body, HourAngle, Observer } from 'astronomy-engine';
import type { BirthPlace } from '../domain/types';
import { isValidTimeZone, localToUtc, tzOffsetMinutes } from '../vedic/astro';

// 真太阳时：太阳正对当地子午线是 12 点。由出生地经度和当天的时差（地球公转不匀）算出，钟表的夏令时也一并扣掉。
export interface SunTime {
  y: number;
  m: number;
  d: number;
  h: number;
  mi: number;
  diff: number; // 比钟表时间快（正）或慢（负）多少分钟
  dst: boolean; // 出生时当地正在用夏令时，钟表拨快了
}

export function trueSolar(t: { y: number; m: number; d: number; h: number; mi: number }, place: BirthPlace | null | undefined): SunTime | null {
  if (!place || !isValidTimeZone(place.tz)) return null;
  const utc = localToUtc(t.y, t.m, t.d, t.h, t.mi, place.tz);
  // 时角 0 是正午；换成 0–24 点，再取离钟表时间最近的那一天
  const sun = (HourAngle(Body.Sun, utc, new Observer(place.lat, place.lon, 0)) + 12) % 24;
  let diff = Math.round(sun * 60 - (t.h * 60 + t.mi));
  if (diff > 720) diff -= 1440;
  if (diff < -720) diff += 1440;
  const at = new Date(Date.UTC(t.y, t.m - 1, t.d, t.h, t.mi + diff));
  const offs = [0, 6].map((m) => tzOffsetMinutes(place.tz, new Date(Date.UTC(t.y, m, 1))));
  return {
    y: at.getUTCFullYear(), m: at.getUTCMonth() + 1, d: at.getUTCDate(), h: at.getUTCHours(), mi: at.getUTCMinutes(),
    diff,
    dst: tzOffsetMinutes(place.tz, utc) > Math.min(...offs),
  };
}

const ZHI = '子丑寅卯辰巳午未申酉戌亥';
export const shiChenOf = (h: number) => ZHI[Math.floor(((h + 1) % 24) / 2)];
export const hm = (t: { h: number; mi: number }) => `${String(t.h).padStart(2, '0')}:${String(t.mi).padStart(2, '0')}`;
