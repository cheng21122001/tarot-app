import { DECK } from '../cards/deck';
import type { Drawn } from './relations';

const rand = (n: number) => crypto.getRandomValues(new Uint32Array(1))[0] % n;

// 把还空着的位置随机抽满：不重复，正逆位各半；已经放好的牌不动。
export function drawRest(draws: (Drawn | null)[]): (Drawn | null)[] {
  const pool = DECK.map((c) => c.id).filter((id) => !draws.some((d) => d?.id === id));
  return draws.map((d) => d ?? { id: pool.splice(rand(pool.length), 1)[0], reversed: rand(2) === 1 });
}
