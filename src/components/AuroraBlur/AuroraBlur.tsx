import { useEffect, useRef } from 'react';
import {
  Camera, Color, Mesh, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderer,
} from 'three';
import { auroraFragmentShader, auroraVertexShader, paletteSize } from './aurora-shader';
import type { AuroraBlurProps } from './AuroraBlur.types';
import './AuroraBlur.css';

const defaultColors = ['#2cf88c', '#25fbcf', '#50caff', '#3555ff', '#ba4dff', '#4c25ba'];
const defaultBackground = '#060814';

function createAurora(host: HTMLDivElement) {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ powerPreference: 'low-power' });
  } catch {
    return;
  }
  const canvas = renderer.domElement;
  host.append(canvas);
  const scene = new Scene();
  const camera = new Camera();
  const geometry = new PlaneGeometry(2, 2);
  const uniforms = {
    uResolution: { value: new Vector2(1, 1) },
    uPointer: { value: new Vector2() },
    uTime: { value: 0 },
    uPhase: { value: 0 },
    uSpeed: { value: 1 },
    uIntensity: { value: 1 },
    uBlur: { value: 0.8 },
    uFrequency: { value: 1 },
    uAmplitude: { value: 1 },
    uNoise: { value: 0.6 },
    uBackground: { value: new Color(defaultBackground) },
    uColors: { value: Array.from({ length: paletteSize }, () => new Color()) },
  };
  const material = new ShaderMaterial({
    uniforms, vertexShader: auroraVertexShader, fragmentShader: auroraFragmentShader,
    depthTest: false, depthWrite: false,
  });
  const quad = new Mesh(geometry, material);
  quad.frustumCulled = false;
  scene.add(quad);

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = new Vector2();
  const target = new Vector2();
  let influence = 0.35;
  let interactive = true;
  let visible = true;
  let contextLost = false;
  let running = false;
  let previousTime: number | undefined;

  function render() {
    if (!contextLost && visible) renderer.render(scene, camera);
  }

  function frame(time: number) {
    const delta = previousTime === undefined ? 0 : Math.min((time - previousTime) / 1000, 0.05);
    previousTime = time;
    uniforms.uTime.value += delta;
    target.copy(pointer).multiplyScalar(interactive ? influence * 0.24 : 0);
    uniforms.uPointer.value.lerp(target, 1 - Math.exp(-4.5 * delta));
    render();
  }

  function syncMotion() {
    const shouldRun = uniforms.uSpeed.value > 0 && !motion.matches && visible && !contextLost;
    if (running !== shouldRun) {
      running = shouldRun;
      previousTime = undefined;
      renderer.setAnimationLoop(running ? frame : null);
    }
    if (motion.matches) uniforms.uPointer.value.set(0, 0);
    render();
  }

  function resize() {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    const maxPixels = 2_600_000;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt(maxPixels / (width * height))));
    renderer.setSize(width, height, false);
    renderer.getDrawingBufferSize(uniforms.uResolution.value);
    render();
  }

  function move(event: PointerEvent) {
    if (!running || !interactive || event.pointerType === 'touch') return;
    const rect = host.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    if (x >= 0 && x <= 1 && y >= 0 && y <= 1) pointer.set(x - 0.5, 0.5 - y);
    else resetPointer();
  }

  function resetPointer() { pointer.set(0, 0); }
  function lost(event: Event) {
    event.preventDefault();
    contextLost = true;
    syncMotion();
  }
  function restored() {
    contextLost = false;
    resize();
    syncMotion();
  }

  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(host);
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncMotion();
  });
  visibilityObserver.observe(host);
  motion.addEventListener('change', syncMotion);
  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', move, { passive: true });
  document.documentElement.addEventListener('pointerleave', resetPointer);
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', restored);
  resize();

  return {
    update({
      colors = defaultColors, backgroundColor = defaultBackground, speed: nextSpeed = 1,
      intensity = 1, blur = 0.8, waveFrequency = 1, waveAmplitude = 1, noiseIntensity = 0.6,
      interactive: nextInteractive = true, mouseInfluence = 0.35,
    }: AuroraBlurProps) {
      const speed = Math.max(0, nextSpeed);
      if (speed !== uniforms.uSpeed.value) {
        uniforms.uPhase.value += uniforms.uTime.value * uniforms.uSpeed.value;
        uniforms.uTime.value = 0;
        uniforms.uSpeed.value = speed;
      }
      influence = Math.max(0, mouseInfluence);
      interactive = nextInteractive;
      if (!interactive) {
        resetPointer();
        uniforms.uPointer.value.set(0, 0);
      }
      uniforms.uIntensity.value = Math.max(0, intensity);
      uniforms.uBlur.value = Math.max(0, blur);
      uniforms.uFrequency.value = Math.max(0, waveFrequency);
      uniforms.uAmplitude.value = Math.max(0, waveAmplitude);
      uniforms.uNoise.value = Math.max(0, noiseIntensity);
      uniforms.uBackground.value.setStyle(backgroundColor);
      const stops = (colors.length ? colors : defaultColors).map(color => new Color(color));
      uniforms.uColors.value.forEach((color, index) => {
        const position = index / (paletteSize - 1) * (stops.length - 1);
        const left = Math.floor(position);
        color.copy(stops[left]).lerp(stops[Math.min(left + 1, stops.length - 1)], position - left);
      });
      syncMotion();
    },
    dispose() {
      renderer.setAnimationLoop(null);
      sizeObserver.disconnect();
      visibilityObserver.disconnect();
      motion.removeEventListener('change', syncMotion);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', resetPointer);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}

export function AuroraBlur(props: AuroraBlurProps) {
  const element = useRef<HTMLDivElement>(null);
  const runtime = useRef<ReturnType<typeof createAurora>>(undefined);
  useEffect(() => {
    const aurora = createAurora(element.current!);
    runtime.current = aurora;
    return () => {
      runtime.current = undefined;
      aurora?.dispose();
    };
  }, []);
  useEffect(() => { runtime.current?.update(props); }, [props]);

  const { className, width, height, backgroundColor = defaultBackground } = props;
  return (
    <div
      ref={element}
      aria-hidden="true"
      className={['aurora-blur', className].filter(Boolean).join(' ')}
      style={{ width, height, backgroundColor }}
    />
  );
}
