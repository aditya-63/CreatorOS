import { mix, smooth } from './math';

function gradient(x: number, y: number, dx: number, dy: number) {
  const seed = Math.imul(x, 1836311903) ^ Math.imul(y, 2971215073);
  const angle = (Math.imul(seed ^ (seed >>> 16), 2246822519) >>> 0) / 4294967296 * Math.PI * 2;
  return Math.cos(angle) * dx + Math.sin(angle) * dy;
}

export function perlin(x: number, y: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const dx = x - ix;
  const dy = y - iy;
  return mix(
    mix(gradient(ix, iy, dx, dy), gradient(ix + 1, iy, dx - 1, dy), smooth(dx)),
    mix(gradient(ix, iy + 1, dx, dy - 1), gradient(ix + 1, iy + 1, dx - 1, dy - 1), smooth(dx)),
    smooth(dy),
  );
}

export function fbm(x: number, y: number) {
  return perlin(x, y) * 0.58 + perlin(x * 2.03 + 11, y * 2.03 + 5) * 0.27
    + perlin(x * 4.11 - 7, y * 4.11 + 13) * 0.15;
}

export const noiseGLSL = /* glsl */ `
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float grad(vec2 cell, vec2 offset) {
    float theta = hash(cell) * 6.2831853;
    return dot(vec2(cos(theta), sin(theta)), offset);
  }
  float perlin(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(grad(i, f), grad(i + vec2(1, 0), f - vec2(1, 0)), u.x),
      mix(grad(i + vec2(0, 1), f - vec2(0, 1)), grad(i + 1.0, f - 1.0), u.x), u.y);
  }
  float fbm(vec2 p) {
    return 0.58 * perlin(p) + 0.27 * perlin(p * 2.03 + vec2(11, 5))
      + 0.15 * perlin(p * 4.11 + vec2(-7, 13));
  }
`;
