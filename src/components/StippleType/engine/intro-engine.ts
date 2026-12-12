import { clamp } from '../utils/math';

export function createIntro() {
  let started: number | undefined;
  let completed = false;
  return {
    replay() { started = undefined; completed = false; },
    complete() { completed = true; },
    progress(now: number, enabled: boolean, duration: number) {
      if (completed || !enabled || duration <= 0) return 1;
      started ??= now;
      const progress = clamp((now - started) / duration, 0, 1);
      if (progress >= 1) completed = true;
      return progress;
    },
  };
}
