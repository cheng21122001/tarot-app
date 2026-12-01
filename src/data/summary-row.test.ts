import { describe, expect, it } from 'vitest';
import { newClient } from '../domain/types';
import { fromRow, toRow } from './rows';

describe('命主性格概括存取', () => {
  it('存进 interpretation 列，取回来不丢', () => {
    const c = { ...newClient(), name: '测', summary: '我写的概括', birth: { calendar: 'solar' as const, date: '2000-08-16', leapMonth: false, time: '04:30', gender: 'female' as const } };
    const row = toRow(c);
    expect(row.interpretation).toBe('我写的概括');
    expect(fromRow(row)).toMatchObject({ type: 'client', summary: '我写的概括' });
  });
});
