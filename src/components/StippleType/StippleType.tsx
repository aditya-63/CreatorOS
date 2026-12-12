import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { createDropEngine } from './engine/ink-drop-engine';
import { createIntro } from './engine/intro-engine';
import { stippleDefaults } from './engine/marbling-engine';
import { createStirEngine } from './engine/stir-engine';
import { createCanvasRenderer } from './rendering/canvas-renderer';
import { createShaderRenderer } from './rendering/shader-renderer';
import { buildTextMask, type MaskLayout, type MaskStyle } from './rendering/text-mask';
import { clamp, mix, normalized } from './utils/math';
import type { StipplePoint, StippleTypeHandle, StippleTypeProps } from './StippleType.types';
import './StippleType.css';

function createStipple(host: HTMLDivElement) {
  const mask = document.createElement('canvas');
  const available = createShaderRenderer(mask) ?? createCanvasRenderer();
  if (!available) return;
  const renderer = available;
  const canvas = renderer.canvas;
  host.prepend(canvas);
  canvas.setAttribute('aria-hidden', 'true');

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const intro = createIntro();
  const stir = createStirEngine();
  const drops = createDropEngine();
  let settings = { ...stippleDefaults, fontFamily: '' };
  let maskStyle: MaskStyle | undefined;
  let layout: MaskLayout | undefined;
  let width = 0;
  let height = 0;
  let pixelRatio = 0;
  let visible = false;
  let lost = false;
  let disposed = false;
  let frameId: number | undefined;
  let lastTime: number | undefined;
  let elapsed = 0;
  let currentTime = 0;
  let progress = 1;
  let introPending = settings.intro && !motion.matches;
  if (motion.matches) intro.complete();
  let pointer: StipplePoint | undefined;
  let goal: StipplePoint | undefined;
  let press: { id: number; x: number; y: number; moved: boolean } | undefined;
  let fontRequest = 0;

  const canAnimate = () => renderer.animated && visible && !lost && !settings.paused && !motion.matches;
  const memory = () => Math.max(0.15, settings.memory);

  function paint() {
    if (!layout || !maskStyle || !visible || lost) return;
    renderer.paint({
      layout, colors: settings.colors, base: settings.baseColor, elapsed, time: currentTime,
      intro: motion.matches || !renderer.animated ? 1 : progress,
      band: Math.max(0.05, settings.bandSize), waviness: Math.max(0, settings.waviness),
      grain: clamp(settings.grain, 0, 1), spacing: Math.max(1, settings.grainSize),
      dotSize: clamp(settings.dotSize, 0.3, 2), radius: Math.max(0, settings.stirRadius),
      strength: Math.max(0, settings.stirStrength), viscosity: clamp(settings.viscosity, 0, 1),
      memory: memory(), strokes: motion.matches ? [] : stir.strokes,
      drops: motion.matches ? [] : drops.drops,
    });
  }

  function active() {
    return introPending || progress < 1 || settings.current !== 0 || stir.active
      || drops.drops.length > 0 || Boolean(goal);
  }

  function schedule() {
    if (frameId === undefined && layout && canAnimate() && active()) frameId = requestAnimationFrame(frame);
    else if ((!canAnimate() || !active()) && frameId !== undefined) {
      cancelAnimationFrame(frameId);
      frameId = undefined;
      lastTime = undefined;
    }
  }

  function frame(now: number) {
    frameId = undefined;
    if (!canAnimate()) return;
    const dt = lastTime === undefined ? 0 : Math.min((now - lastTime) / 1000, 0.045);
    lastTime = now;
    elapsed += dt;
    currentTime += dt * settings.current;
    if (goal && pointer && dt > 0) {
      const t = 1 - Math.exp(-24 * dt);
      const next = { x: mix(pointer.x, goal.x, t), y: mix(pointer.y, goal.y, t) };
      stir.segment(pointer, next, elapsed, dt, width, height);
      pointer = next;
      if (Math.hypot((next.x - goal.x) * width, (next.y - goal.y) * height) < 0.6) goal = undefined;
    }
    stir.update(elapsed, dt, width, height, memory());
    drops.expire(elapsed, memory());
    progress = intro.progress(elapsed, settings.intro, settings.introDuration);
    introPending = false;
    paint();
    schedule();
    if (frameId === undefined) lastTime = undefined;
  }

  function rebuild() {
    if (!maskStyle || !width || !height || disposed) return;
    layout = buildTextMask(mask, width, height, pixelRatio, maskStyle);
    renderer.mask(mask);
    paint();
    schedule();
  }

  function resize() {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    const cap = Math.sqrt(1_800_000 / (w * h));
    const scale = Math.min(window.devicePixelRatio || 1, 1.65, cap) * clamp(settings.quality, 0.25, 1);
    if (w === width && h === height && scale === pixelRatio) return;
    width = w;
    height = h;
    pixelRatio = scale;
    renderer.resize(width, height, pixelRatio);
    rebuild();
  }

  function updateMaskStyle() {
    const family = settings.fontFamily && settings.fontFamily !== 'inherit'
      ? settings.fontFamily : getComputedStyle(host).fontFamily;
    const next = {
      text: settings.text, family, fontWeight: settings.fontWeight, fontSize: settings.fontSize,
      letterSpacing: settings.letterSpacing, lineHeight: settings.lineHeight,
    };
    if (maskStyle && (Object.keys(next) as (keyof MaskStyle)[]).every(key => maskStyle?.[key] === next[key])) return;
    maskStyle = next;
    rebuild();
    const request = ++fontRequest;
    if (document.fonts && next.text.trim()) {
      document.fonts.load(`${next.fontWeight} ${next.fontSize}px ${family}`, next.text).then(() => {
        if (request === fontRequest) rebuild();
      }).catch(() => { /* Keep the browser's fallback font. */ });
    }
  }

  function replay() {
    if (!renderer.animated || motion.matches || !settings.intro) return;
    intro.replay();
    introPending = true;
    if (canAnimate()) {
      progress = 0;
      paint();
    }
    schedule();
  }

  function drop(x: number, y: number, size = settings.dropSize) {
    if (!canAnimate() || !settings.dropInk) return;
    drops.add(x, y, size, elapsed);
    schedule();
  }

  function position(event: PointerEvent) {
    const rect = host.getBoundingClientRect();
    return normalized({ x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height });
  }

  function down(event: PointerEvent) {
    if (!settings.interactive || !canAnimate() || event.button !== 0 || !event.isPrimary) return;
    press = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    pointer = position(event);
    goal = undefined;
  }

  function move(event: PointerEvent) {
    if (!settings.interactive || !canAnimate() || !event.isPrimary) return;
    if (event.pointerType === 'touch' && press?.id !== event.pointerId) return;
    if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 6) press.moved = true;
    const point = position(event);
    if (!pointer) pointer = point;
    else goal = point;
    schedule();
  }

  function up(event: PointerEvent) {
    if (press?.id !== event.pointerId) return;
    if (!press.moved && event.target === host) {
      const point = position(event);
      drop(point.x, point.y);
    }
    press = undefined;
  }

  function cancel() {
    press = undefined;
    pointer = undefined;
    goal = undefined;
  }

  function motionChanged() {
    if (motion.matches) {
      cancel();
      progress = 1;
      introPending = false;
      intro.complete();
    }
    paint();
    schedule();
  }

  function contextLost(event: Event) {
    event.preventDefault();
    lost = true;
    schedule();
  }
  function restored() {
    lost = false;
    rebuild();
  }

  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && introPending && canAnimate()) progress = 0;
    paint();
    schedule();
  });
  const observer = new ResizeObserver(resize);
  intersection.observe(host);
  observer.observe(host);
  motion.addEventListener('change', motionChanged);
  document.fonts?.addEventListener('loadingdone', rebuild);
  window.addEventListener('resize', resize);
  host.addEventListener('pointerdown', down);
  host.addEventListener('pointermove', move, { passive: true });
  host.addEventListener('pointerup', up);
  host.addEventListener('pointerleave', cancel);
  host.addEventListener('pointercancel', cancel);
  canvas.addEventListener('webglcontextlost', contextLost);
  canvas.addEventListener('webglcontextrestored', restored);

  return {
    update(props: StippleTypeProps) {
      const previousText = settings.text;
      const previousIntro = settings.intro;
      const supplied = Object.fromEntries(Object.entries(props).filter(([, value]) => value !== undefined));
      settings = { ...stippleDefaults, ...supplied, fontFamily: props.fontFamily ?? '' };
      if (!settings.interactive || settings.paused) cancel();
      if (!settings.intro) {
        progress = 1;
        introPending = false;
      } else if (settings.text !== previousText || !previousIntro) replay();
      resize();
      updateMaskStyle();
      paint();
      schedule();
    },
    replay,
    drop,
    stir(from: StipplePoint, to: StipplePoint, duration = 0.55) {
      if (!canAnimate()) return;
      stir.animate(from, to, duration, elapsed);
      schedule();
    },
    dispose() {
      disposed = true;
      if (frameId !== undefined) cancelAnimationFrame(frameId);
      intersection.disconnect();
      observer.disconnect();
      motion.removeEventListener('change', motionChanged);
      document.fonts?.removeEventListener('loadingdone', rebuild);
      window.removeEventListener('resize', resize);
      host.removeEventListener('pointerdown', down);
      host.removeEventListener('pointermove', move);
      host.removeEventListener('pointerup', up);
      host.removeEventListener('pointerleave', cancel);
      host.removeEventListener('pointercancel', cancel);
      canvas.removeEventListener('webglcontextlost', contextLost);
      canvas.removeEventListener('webglcontextrestored', restored);
      renderer.dispose();
    },
  };
}

export const StippleType = forwardRef<StippleTypeHandle, Omit<StippleTypeProps, 'ref'>>(
  function StippleType(props, ref) {
    const host = useRef<HTMLDivElement>(null);
    const scene = useRef<ReturnType<typeof createStipple>>(undefined);
    const [fallback, showFallback] = useState(false);
    useImperativeHandle(ref, () => ({
      drop: (x, y, size) => scene.current?.drop(x, y, size),
      stir: (from, to, duration) => scene.current?.stir(from, to, duration),
      replay: () => scene.current?.replay(),
    }), []);
    useEffect(() => {
      const runtime = createStipple(host.current!);
      scene.current = runtime;
      if (!runtime) showFallback(true);
      return () => {
        scene.current = undefined;
        runtime?.dispose();
      };
    }, []);
    useEffect(() => { scene.current?.update(props); }, [props]);

    const { children, className, style, text = stippleDefaults.text, interactive = true } = props;
    return (
      <div ref={host} className={['stipple-type', className].filter(Boolean).join(' ')}
        style={style} data-interactive={interactive || undefined}>
        <span className="stipple-type__fallback" data-visible={fallback || undefined} aria-hidden="true">{text}</span>
        <span className="stipple-type__accessible">{text}</span>
        {children != null && <div className="stipple-type__content">{children}</div>}
      </div>
    );
  },
);
