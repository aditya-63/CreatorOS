import type { StipplePoint } from '../StippleType.types';
import { normalized } from '../utils/math';

export const maxDrops = 8;

interface InkDrop { point: StipplePoint; size: number; born: number; ink: number }

export function createDropEngine() {
  const drops: InkDrop[] = [];
  let nextInk = 0;
  return {
    add(x: number, y: number, size: number, now: number) {
      if (size <= 0) return;
      if (drops.length >= maxDrops) drops.shift();
      drops.push({ point: normalized({ x, y }), size, born: now, ink: nextInk++ % 3 });
    },
    expire(now: number, memory: number) {
      while (drops.length && now - drops[0].born >= memory) drops.shift();
    },
    get drops(): readonly InkDrop[] { return drops; },
  };
}
