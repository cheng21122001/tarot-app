import type { BaziChart } from './chart';
import { WX } from './relations';

// 日主身强身弱与喜忌：扶抑为主、调候为辅。
// 计分：天干每字 1 分；地支按藏干本气 0.6、中气 0.3、余气 0.1 分摊，月支整体乘 3（月令最重），其余地支乘 1.5。
// 生我、同我的算帮扶，其余算克泄耗。

const SHENG: Record<string, string> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const KE: Record<string, string> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
const shengMe = (wx: string) => Object.keys(SHENG).find((k) => SHENG[k] === wx)!;
const keMe = (wx: string) => Object.keys(KE).find((k) => KE[k] === wx)!;
const HID_W = [0.6, 0.3, 0.1];

export interface Strength {
  level: '身强' | '偏强' | '偏弱' | '身弱';
  ratio: number; // 帮扶占比
  deLing: boolean;
  roots: string[]; // 有根的地支
  helpers: string[]; // 天干帮扶的字
  xi: { wx: string; role: string }[];
  ji: { wx: string; role: string }[];
  tiaoHou: string; // 调候提示，可能为空
  text: string;
}

export function riZhuStrength(c: BaziChart): Strength {
  const day = c.pillars[2].gan;
  const me = WX[day];
  const yin = shengMe(me);
  const helps = (wx: string) => wx === me || wx === yin;
  let help = 0;
  let total = 0;
  const helpers: string[] = [];
  for (const p of c.pillars) {
    if (p.label !== '日柱') {
      total += 1;
      if (helps(WX[p.gan])) {
        help += 1;
        helpers.push(`${p.label.replace('柱', '干')}${p.gan}`);
      }
    }
    const zw = p.label === '月柱' ? 3 : 1.5;
    const ws = HID_W.slice(0, p.hidden.length);
    const sum = ws.reduce((a, b) => a + b, 0);
    p.hidden.forEach((h, k) => {
      const w = (zw * ws[k]) / sum;
      total += w;
      if (helps(WX[h.gan])) help += w;
    });
  }
  const ratio = help / total;
  const month = c.pillars[1];
  const monthWx = WX[month.hidden[0].gan];
  const deLing = helps(monthWx);
  const roots = c.pillars.filter((p) => p.hidden.some((h) => WX[h.gan] === me)).map((p) => `${p.label.replace('柱', '支')}${p.zhi}`);
  const level: Strength['level'] = ratio >= 0.6 ? '身强' : ratio >= 0.5 ? '偏强' : ratio >= 0.38 ? '偏弱' : '身弱';
  const strong = ratio >= 0.5;

  const shi = SHENG[me];
  const cai = KE[me];
  const guan = keMe(me);
  const list = (pairs: [string, string][]) => pairs.map(([wx, role]) => ({ wx, role }));
  const xi = strong ? list([[shi, '食伤'], [cai, '财'], [guan, '官杀']]) : list([[yin, '印'], [me, '比劫']]);
  const ji = strong ? list([[yin, '印'], [me, '比劫']]) : list([[shi, '食伤'], [cai, '财'], [guan, '官杀']]);

  // 调候：夏月（巳午未）燥热喜水，冬月（亥子丑）寒冷喜火
  const z = month.zhi;
  const tiaoHou = '巳午未'.includes(z) && me !== '水' ? `生在夏季${z}月，燥热，另需水调候` : '亥子丑'.includes(z) && me !== '火' ? `生在冬季${z}月，寒冷，另需火调候` : '';

  const why = [
    deLing ? `得令（${z}月${monthWx}当令，${monthWx === me ? '同我' : '生我'}）` : `失令（${z}月${monthWx}当令，${monthWx === SHENG[me] ? '泄我' : monthWx === KE[me] ? '耗我' : '克我'}）`,
    roots.length ? `得地（在${roots.join('、')}有根）` : '不得地（地支无根）',
    helpers.length ? `得势（天干有${helpers.join('、')}帮扶）` : '不得势（天干无印比帮扶）',
  ];
  const fmt = (xs: { wx: string; role: string }[]) => xs.map((x) => `${x.wx}（${x.role}）`).join('、');
  const text = `${day}${me}日主${level}：${why.join('，')}，帮扶约占${Math.round(ratio * 100)}%。${strong ? '身强宜克泄耗' : '身弱宜生扶'}，喜${fmt(xi)}，忌${fmt(ji)}。${tiaoHou ? `${tiaoHou}，水火调候和扶抑冲突时，以全局寒暖燥湿为先。` : ''}`;
  return { level, ratio, deLing, roots, helpers, xi, ji, tiaoHou, text };
}
