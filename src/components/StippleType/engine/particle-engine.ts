export const maxStrokes = 24;

export const particleGLSL = /* glsl */ `
  vec2 grainCenter(vec2 grid, float spacing) {
    vec2 jitter = vec2(hash(grid + 11.0), hash(grid + 28.0)) - 0.5;
    return (grid + 0.5 + jitter * 0.33) * spacing;
  }

  float grainCoverage(vec2 point, vec2 center, vec2 displace, vec2 cell, float spacing) {
    float radius = spacing * clamp(0.29 * uDotSize * (0.73 + 0.52 * hash(cell + 7.0)), 0.08, 0.54);
    float distanceToGrain = length(point - center - displace);
    float feather = max(0.39, fwidth(distanceToGrain));
    return 1.0 - smoothstep(max(0.0, radius - feather * 0.55), radius + feather * 0.55, distanceToGrain);
  }
`;
