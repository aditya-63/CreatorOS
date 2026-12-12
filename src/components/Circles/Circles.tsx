import { useEffect, useRef } from 'react';
import { circleBackground, circleSettings, drawCircles, drawImageOrbits, drawRipple } from './circles-utils';
import type { CirclesProps } from './Circles.types';
import './Circles.css';

function createScene(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d');
  if (!context) return;
  const ctx = context;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0, y: 0 };
  const target = { x: 0, y: 0 };
  const ripples: { x: number; y: number; born: number }[] = [];
  const images = new Map<string, HTMLImageElement>();
  const phases: number[] = [];
  let press: { id: number; x: number; y: number } | undefined;
  let settings = circleSettings({});
  let width = 1;
  let height = 1;
  let time = 0;
  let elapsed = 0;
  let last: number | undefined;
  let frameId: number | undefined;
  let visible = true;

  function paint() {
    if (!visible) return;
    if (settings.rows) drawImageOrbits(ctx, width, height, phases, pointer, settings, images);
    else drawCircles(ctx, width, height, time, pointer, settings);
    const span = Math.min(width, height);
    for (const ripple of ripples) {
      drawRipple(ctx, ripple.x * width, ripple.y * height, span, (elapsed - ripple.born) / 0.95, settings);
    }
  }

  function tick(now: number) {
    const dt = last === undefined ? 0 : Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt * settings.speed;
    const { rows, direction, alternateDirection, rotationDuration, rowDelay } = settings;
    for (let index = 0; index < (rows?.length ?? 0); index++) {
      const sign = (direction === 'clockwise' ? 1 : -1) * (alternateDirection && index % 2 ? -1 : 1);
      const delta = sign * dt * settings.speed * Math.PI * 2 / (rotationDuration + index * rowDelay);
      phases[index] = ((phases[index] ?? 0) + delta) % (Math.PI * 2);
    }
    elapsed += dt;
    const smoothing = 1 - Math.exp(-5 * dt);
    pointer.x += (target.x - pointer.x) * smoothing;
    pointer.y += (target.y - pointer.y) * smoothing;
    while (ripples.length && elapsed - ripples[0].born >= 1.2) ripples.shift();
    paint();
    frameId = requestAnimationFrame(tick);
  }

  function sync() {
    const play = visible && !motion.matches && settings.speed > 0;
    if (play && frameId === undefined) {
      last = undefined;
      frameId = requestAnimationFrame(tick);
    } else if (!play && frameId !== undefined) {
      cancelAnimationFrame(frameId);
      frameId = undefined;
    }
    if (motion.matches || !settings.interactive) {
      resetPointer();
      pointer.x = pointer.y = 0;
      ripples.length = 0;
    }
    paint();
  }

  function resize() {
    width = Math.max(1, canvas.clientWidth);
    height = Math.max(1, canvas.clientHeight);
    const dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(3_000_000 / (width * height)));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    paint();
  }

  function move(event: PointerEvent) {
    if (!settings.interactive || frameId === undefined) return;
    if (event.pointerType === 'touch' && press?.id !== event.pointerId) return;
    const rect = canvas.getBoundingClientRect();
    target.x = (event.clientX - rect.left) / rect.width * 2 - 1;
    target.y = (event.clientY - rect.top) / rect.height * 2 - 1;
  }

  function resetPointer() { target.x = target.y = 0; }
  function down(event: PointerEvent) {
    if (!settings.interactive || frameId === undefined || event.button !== 0 || !event.isPrimary) return;
    press = { id: event.pointerId, x: event.clientX, y: event.clientY };
    move(event);
  }
  function up(event: PointerEvent) {
    if (press?.id !== event.pointerId) return;
    const distance = Math.hypot(event.clientX - press.x, event.clientY - press.y);
    press = undefined;
    if (event.pointerType === 'touch') resetPointer();
    if (distance > 8 || !settings.interactive || !settings.ripple || frameId === undefined) return;
    const rect = canvas.getBoundingClientRect();
    if (ripples.length >= 6) ripples.shift();
    ripples.push({ x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height, born: elapsed });
  }
  function cancel() {
    press = undefined;
    resetPointer();
  }

  const sizeObserver = new ResizeObserver(resize);
  const intersectionObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  sizeObserver.observe(canvas);
  intersectionObserver.observe(canvas);
  motion.addEventListener('change', sync);
  window.addEventListener('resize', resize);
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move, { passive: true });
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', cancel);
  canvas.addEventListener('pointerleave', cancel);
  resize();

  return {
    update(props: CirclesProps) {
      settings = circleSettings(props);
      const urls = new Set(settings.rows?.flat());
      for (const [url, image] of images) {
        if (urls.has(url)) continue;
        image.onload = null;
        images.delete(url);
      }
      for (const url of urls) {
        if (images.has(url)) continue;
        const image = new Image();
        image.onload = paint;
        images.set(url, image);
        image.src = url;
      }
      if (!settings.ripple) ripples.length = 0;
      sync();
    },
    dispose() {
      if (frameId !== undefined) cancelAnimationFrame(frameId);
      for (const image of images.values()) image.onload = null;
      images.clear();
      sizeObserver.disconnect();
      intersectionObserver.disconnect();
      motion.removeEventListener('change', sync);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', cancel);
      canvas.removeEventListener('pointerleave', cancel);
    },
  };
}

export function Circles(props: CirclesProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof createScene>>(undefined);
  useEffect(() => {
    const renderer = createScene(canvas.current!);
    scene.current = renderer;
    return () => {
      renderer?.dispose();
      scene.current = undefined;
    };
  }, []);
  useEffect(() => { scene.current?.update(props); }, [props]);

  const { width, height, backgroundColor = circleBackground, interactive = true, className } = props;
  return (
    <div
      className={['circles', className].filter(Boolean).join(' ')}
      data-interactive={interactive || undefined}
      style={{ width, height, backgroundColor }}
      aria-hidden="true"
    >
      <canvas ref={canvas} />
    </div>
  );
}
