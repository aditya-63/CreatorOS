import {
  Camera, CanvasTexture, LinearFilter, Mesh, PlaneGeometry, Scene, ShaderMaterial,
  Vector2, Vector3, Vector4, WebGLRenderer,
} from 'three';
import type { StipplePoint } from '../StippleType.types';
import { maxDrops } from '../engine/ink-drop-engine';
import { maxStrokes } from '../engine/particle-engine';
import { rgb } from '../utils/color';
import type { MaskLayout } from './text-mask';
import { vertex, fragment } from './shaders';

export interface Frame {
  layout: MaskLayout;
  colors: [string, string];
  base: string;
  elapsed: number;
  time: number;
  intro: number;
  band: number;
  waviness: number;
  grain: number;
  spacing: number;
  dotSize: number;
  radius: number;
  strength: number;
  viscosity: number;
  memory: number;
  strokes: readonly { from: StipplePoint; to: StipplePoint; born: number; strength: number }[];
  drops: readonly { point: StipplePoint; size: number; born: number; ink: number }[];
}

export function createShaderRenderer(mask: HTMLCanvasElement) {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'low-power' });
  } catch {
    return;
  }

  renderer.setClearColor(0, 0);
  const texture = new CanvasTexture(mask);
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = false;
  const uniforms = {
    uMask: { value: texture }, uSize: { value: new Vector2(1, 1) }, uBounds: { value: new Vector4() },
    uInkA: { value: new Vector3() }, uInkB: { value: new Vector3() }, uBase: { value: new Vector3() },
    uTime: { value: 0 }, uFont: { value: 1 }, uIntro: { value: 1 }, uBand: { value: 0.5 },
    uWaviness: { value: 1.2 }, uGrain: { value: 0 }, uSpacing: { value: 2 }, uDotSize: { value: 1 },
    uStrength: { value: 1 }, uRadius: { value: 1 }, uViscosity: { value: 0.5 },
    uStrokeCount: { value: 0 }, uDropCount: { value: 0 },
    uStrokes: { value: Array.from({ length: maxStrokes }, () => new Vector4()) },
    uStrokeMeta: { value: Array.from({ length: maxStrokes }, () => new Vector2()) },
    uDrops: { value: Array.from({ length: maxDrops }, () => new Vector4()) },
    uDropMeta: { value: Array.from({ length: maxDrops }, () => new Vector2()) },
  };
  const scene = new Scene();
  const camera = new Camera();
  const geometry = new PlaneGeometry(2, 2);
  const material = new ShaderMaterial({
    uniforms, vertexShader: vertex, fragmentShader: fragment, depthTest: false, depthWrite: false,
  });
  const quad = new Mesh(geometry, material);
  quad.frustumCulled = false;
  scene.add(quad);
  let lastColors: string[] = [];

  return {
    canvas: renderer.domElement,
    animated: true,
    resize(width: number, height: number, pixelRatio: number) {
      uniforms.uSize.value.set(width, height);
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
    },
    mask(value: HTMLCanvasElement) {
      texture.image = value;
      texture.needsUpdate = true;
    },
    paint(frame: Frame) {
      const [a, b] = frame.colors;
      if (a !== lastColors[0] || b !== lastColors[1] || frame.base !== lastColors[2]) {
        uniforms.uInkA.value.set(...rgb(a));
        uniforms.uInkB.value.set(...rgb(b));
        uniforms.uBase.value.set(...rgb(frame.base));
        lastColors = [a, b, frame.base];
      }

      uniforms.uBounds.value.set(frame.layout.left, frame.layout.top, frame.layout.right, frame.layout.bottom);
      uniforms.uFont.value = frame.layout.fontSize;
      uniforms.uIntro.value = frame.intro;
      uniforms.uTime.value = frame.time;
      uniforms.uBand.value = frame.band;
      uniforms.uWaviness.value = frame.waviness;
      uniforms.uGrain.value = frame.grain;
      uniforms.uSpacing.value = frame.spacing;
      uniforms.uDotSize.value = frame.dotSize;
      uniforms.uRadius.value = Math.max(1, frame.radius * frame.layout.fontSize);
      uniforms.uStrength.value = frame.strength;
      uniforms.uViscosity.value = frame.viscosity;
      uniforms.uStrokeCount.value = frame.strokes.length;
      uniforms.uDropCount.value = frame.drops.length;
      frame.strokes.forEach(({ from, to, born, strength }, index) => {
        uniforms.uStrokes.value[index].set(from.x, from.y, to.x, to.y);
        uniforms.uStrokeMeta.value[index].set((frame.elapsed - born) / frame.memory, strength);
      });
      frame.drops.forEach(({ point, born, size, ink }, index) => {
        uniforms.uDrops.value[index].set(point.x, point.y, (frame.elapsed - born) / frame.memory, size);
        uniforms.uDropMeta.value[index].set(ink, 0);
      });

      renderer.render(scene, camera);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      texture.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
