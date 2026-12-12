import { marblingGLSL } from '../engine/marbling-engine';
import { maxDrops } from '../engine/ink-drop-engine';
import { maxStrokes, particleGLSL } from '../engine/particle-engine';
import { noiseGLSL } from '../utils/noise';

export const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const fragment = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uMask;
  uniform vec2 uSize;
  uniform vec4 uBounds;
  uniform vec3 uBase, uInkA, uInkB;
  uniform float uFont, uTime, uBand, uWaviness, uGrain, uSpacing, uDotSize, uIntro;
  uniform float uRadius, uStrength, uViscosity;
  uniform int uStrokeCount, uDropCount;
  uniform vec4 uStrokes[${maxStrokes}];
  uniform vec2 uStrokeMeta[${maxStrokes}];
  uniform vec4 uDrops[${maxDrops}];
  uniform vec2 uDropMeta[${maxDrops}];

  ${noiseGLSL}
  ${marblingGLSL}
  ${particleGLSL}

  float maskAt(vec2 p) {
    vec2 uv = p / uSize;
    return texture2D(uMask, vec2(uv.x, 1.0 - uv.y)).a;
  }

  void main() {
    vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uSize;
    float bleed = uFont * 0.31 + uSpacing * 2.4 + 3.0;
    if (any(lessThan(p, uBounds.xy - bleed)) || any(greaterThan(p, uBounds.zw + bleed))) discard;
    float initialMask = maskAt(p);
    if (uStrokeCount == 0 && uDropCount == 0 && uGrain == 0.0 && uIntro >= 1.0) {
      if (initialMask < 0.004) discard;
      vec3 ink = marble(p / uFont + vec2(0.8, 2.1), uTime);
      gl_FragColor = vec4(clamp(ink + (hash(floor(p * 1.6)) - 0.5) * 0.022, 0.0, 1.0), initialMask);
      return;
    }

    vec2 flow = vec2(0.0);
    float disturbance = 0.0;
    for (int i = 0; i < ${maxStrokes}; i++) {
      if (i >= uStrokeCount) break;
      vec2 start = uStrokes[i].xy * uSize;
      vec2 end = uStrokes[i].zw * uSize;
      vec2 line = end - start;
      float travel = max(length(line), 0.001);
      vec2 direction = line / travel;
      vec2 offset = p - (start + line * clamp(dot(p - start, direction) / travel, 0.0, 1.0));
      float d = length(offset) / uRadius;
      if (d >= 1.0) continue;
      float age = uStrokeMeta[i].x;
      float life = (1.0 - age) * (1.0 - age) * exp(-age * uViscosity * 5.0);
      float influence = life * uStrokeMeta[i].y * (1.0 - smoothstep(0.0, 1.0, d)) * uStrength;
      vec2 swirl = vec2(-offset.y, offset.x) / uRadius;
      flow += (direction * 0.66 + swirl * (1.1 - age * 0.6)) * influence;
      disturbance += influence;
    }

    vec3 dropColor = vec3(0.0);
    float dropMix = 0.0;
    for (int i = 0; i < ${maxDrops}; i++) {
      if (i >= uDropCount) break;
      vec2 offset = p - uDrops[i].xy * uSize;
      float progress = uDrops[i].z;
      float size = uDrops[i].w * uFont;
      float radius = max(0.1, size * mix(0.09, 1.25, 1.0 - exp(-progress * 8.0)));
      float d = length(offset) / radius;
      float life = 1.0 - smoothstep(0.08, 1.0, progress);
      float ring = exp(-abs(d - 1.0) * 5.5) * life;
      flow += offset / max(1.0, length(offset)) * ring * size / uFont * 2.0;
      disturbance += ring * 0.33;
      float coverage = (1.0 - smoothstep(0.66, 1.05, d)) * life * 0.86;
      float ink = uDropMeta[i].x;
      vec3 tint = mix(ink < 0.5 ? uInkA : uInkB, uBase, ink > 1.5 ? 0.82 : 0.16);
      dropColor = mix(dropColor, tint, coverage / max(0.001, dropMix + coverage));
      dropMix = min(1.0, dropMix + coverage);
    }

    vec2 displacement = flow / (1.0 + length(flow) * 0.85) * uFont * 0.24;
    float breakup = 1.0 - exp(-disturbance * 1.75);
    float spacing = max(1.35, uSpacing * clamp(uFont / 124.0, 0.59, 2.4));
    vec2 samplePoint = p - displacement * breakup;
    vec2 grid = floor(samplePoint / spacing);
    vec2 grain = grainCenter(grid, spacing);
    float energy = hash(grid + 21.0);
    vec2 scatter = vec2(energy - 0.5, hash(grid + 53.0) - 0.5);
    vec2 localScatter = scatter * breakup * spacing * 0.67;
    float dots = grainCoverage(samplePoint, grain, localScatter, grid, spacing) * maskAt(grain);
    float phase = (grain.x - uBounds.x) / max(1.0, uBounds.z - uBounds.x);
    float reveal = smoothstep(-0.13, 0.09, uIntro * 1.55 - phase - energy * 0.24);
    float blend = max(max(uGrain, breakup), 1.0 - smoothstep(0.73, 1.0, uIntro));
    float solid = maskAt(p - displacement * breakup * 0.32);
    float alpha = mix(solid, dots, blend) * mix(reveal, 1.0, step(0.999, uIntro));
    if (alpha < 0.002) discard;

    vec2 inkPoint = mix(p, grain + displacement * breakup, blend * 0.75) - displacement * 1.6;
    vec3 ink = marble(inkPoint / uFont + vec2(0.8, 2.1), uTime);
    ink = mix(ink, dropColor, dropMix);
    float paperGrain = (hash(floor(p * 1.6)) - 0.5) * (0.022 + 0.07 * blend);
    gl_FragColor = vec4(clamp(ink + paperGrain, 0.0, 1.0), alpha);
  }
`;
