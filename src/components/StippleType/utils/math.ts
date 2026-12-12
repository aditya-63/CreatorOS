import type { StipplePoint } from '../StippleType.types';

export const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};
export const normalized = ({ x, y }: StipplePoint): StipplePoint => ({
  x: clamp(x, 0, 1), y: clamp(y, 0, 1),
});
