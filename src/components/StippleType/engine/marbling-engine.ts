import { smooth } from '../utils/math';
import { fbm } from '../utils/noise';

export const stippleDefaults = {
  text: 'Made by hand', colors: ['#3F3F46', '#A1A1AA'] as [string, string], baseColor: '#F4F4F5',
  bandSize: 0.5, waviness: 1.2, grain: 0, grainSize: 2, dotSize: 1, current: 1,
  fontWeight: 800, fontSize: 124, letterSpacing: -0.02, lineHeight: 1, interactive: true,
  stirStrength: 1, stirRadius: 0.5, dropInk: true, dropSize: 0.5, viscosity: 0.5,
  memory: 8, intro: true, introDuration: 1.8, paused: false, quality: 1,
};

export function marbleWeights(x: number, y: number, bandSize: number, waviness: number) {
  const warp = fbm(x * 0.68 + 5, y * 0.68 + 2);
  const fold = fbm(x * 1.12, y * 1.12 + warp * 2.2);
  const vein = Math.abs(Math.sin((y + x * 0.22 + waviness * (fold * 0.9 + warp * 0.7))
    * Math.PI / Math.max(0.05, bandSize)));
  return [1 - smooth((vein - 0.18) / 0.52), 1 - smooth(Math.abs(vein - 0.59) / 0.19)];
}

export const marblingGLSL = /* glsl */ `
  vec3 marble(vec2 p, float time) {
    vec2 drift = vec2(time * 0.12, -time * 0.085);
    float warp = fbm(p * 0.68 + vec2(5, 2) + drift);
    float fold = fbm(p * 1.12 + vec2(warp * 1.8, warp * 2.2) - drift * 0.65);
    float ripple = fbm(p * 2.35 + vec2(fold * 2.1, warp) + drift * 0.42);
    float lane = p.y + p.x * 0.22 + uWaviness * (fold * 0.92 + warp * 0.7 + ripple * 0.16);
    float wave = abs(sin((lane - time * 0.04) * 3.14159265 / uBand));
    float broad = 1.0 - smoothstep(0.17, 0.70, wave);
    float thread = 1.0 - smoothstep(0.035, 0.19, abs(wave - 0.61 + ripple * 0.23));
    vec3 body = mix(uBase, uInkA, broad * (0.85 + ripple * 0.24));
    return mix(body, uInkB, thread * 0.78);
  }
`;
