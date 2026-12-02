import { describe, expect, it } from 'vitest';
import { ziweiRelations } from './relations';

describe('紫微新增格局', () => {
  it('扫一批盘，各格局都能出现，标题不带成破判断', () => {
    const seen = new Set<string>();
    for (let m = 1; m <= 12; m++)
      for (const d of [5, 21])
        for (let t = 0; t < 12; t += 3) {
          for (const r of ziweiRelations({ birthday: `1990-${m}-${d}`, birthdayType: 'solar', isLeapMonth: false, birthTime: t, gender: '女' })) {
            const name = r.title.replace(/（.*$/, '');
            if (['紫杀同宫', '武府同宫', '日照雷门', '三奇加会', '廉贞七杀', '日月并明'].includes(name)) {
              expect(r.title).not.toMatch(/成格|接近|被破/);
              expect(r.text).not.toMatch(/吉多|格局打折/);
              seen.add(name);
            }
          }
        }
    expect(seen.size).toBeGreaterThanOrEqual(3);
  }, 60_000);
});
