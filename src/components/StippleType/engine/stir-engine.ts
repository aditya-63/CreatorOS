import type { StipplePoint } from '../StippleType.types';
import { clamp, mix, normalized, smooth } from '../utils/math';
import { maxStrokes } from './particle-engine';

interface Stroke { from: StipplePoint; to: StipplePoint; born: number; strength: number }
interface Gesture { from: StipplePoint; to: StipplePoint; last: StipplePoint; born: number; duration: number }

export function createStirEngine() {
  const strokes: Stroke[] = [];
  const gestures: Gesture[] = [];

  function segment(from: StipplePoint, to: StipplePoint, now: number, dt: number, width: number, height: number) {
    const speed = Math.hypot((to.x - from.x) * width, (to.y - from.y) * height) / Math.max(0.008, dt);
    if (speed < 5) return;
    if (strokes.length >= maxStrokes) strokes.shift();
    strokes.push({ from, to, born: now, strength: clamp(speed / 650, 0.13, 1.35) });
  }

  return {
    segment,
    animate(from: StipplePoint, to: StipplePoint, duration: number, now: number) {
      if (gestures.length >= 8) gestures.shift();
      gestures.push({ from: normalized(from), to: normalized(to), last: normalized(from), born: now,
        duration: Math.max(0.08, duration) });
    },
    update(now: number, dt: number, width: number, height: number, memory: number) {
      for (let index = gestures.length - 1; index >= 0; index--) {
        const gesture = gestures[index];
        const progress = clamp((now - gesture.born) / gesture.duration, 0, 1);
        const t = smooth(progress);
        const point = { x: mix(gesture.from.x, gesture.to.x, t), y: mix(gesture.from.y, gesture.to.y, t) };
        segment(gesture.last, point, now, dt, width, height);
        gesture.last = point;
        if (progress >= 1) gestures.splice(index, 1);
      }
      while (strokes.length && now - strokes[0].born >= memory) strokes.shift();
    },
    get strokes(): readonly Stroke[] { return strokes; },
    get active() { return strokes.length > 0 || gestures.length > 0; },
  };
}
