export const paletteSize = 8;

export const auroraVertexShader = /* glsl */ `
  void main() {
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const auroraFragmentShader = /* glsl */ `
  uniform vec2 uResolution;
  uniform vec2 uPointer;
  uniform float uTime;
  uniform float uPhase;
  uniform float uSpeed;
  uniform float uIntensity;
  uniform float uBlur;
  uniform float uFrequency;
  uniform float uAmplitude;
  uniform float uNoise;
  uniform vec3 uBackground;
  uniform vec3 uColors[${paletteSize}];

  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }

  float noise(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(cell), hash(cell + vec2(1, 0)), f.x),
               mix(hash(cell + vec2(0, 1)), hash(cell + 1.0), f.x), f.y);
  }

  vec3 palette(float value) {
    float index = clamp(value, 0.0, 1.0) * float(${paletteSize - 1});
    vec3 color = vec3(0.0);
    for (int i = 0; i < ${paletteSize}; i++) {
      color += uColors[i] * max(0.0, 1.0 - abs(index - float(i)));
    }
    return color;
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / uResolution;
    float aspect = clamp(uResolution.x / uResolution.y, 0.65, 2.5);
    vec2 p = uv - 0.5;
    p.x *= mix(1.0, aspect, 0.35);
    p -= uPointer;
    float time = (uPhase + uTime * uSpeed) * 0.24;
    float drift = noise(vec2(p.x * 2.5 - time * 0.36, p.y * 3.0 + time * 0.29));
    float detail = noise(p * vec2(8.0, 5.0) + vec2(time * 0.43, -time * 0.31));
    float x = p.x + (drift - 0.5) * 0.15 * uNoise;

    vec3 light = vec3(0.0);
    for (int i = 0; i < 5; i++) {
      float layer = float(i);
      float phase = time * (0.72 + layer * 0.12) + layer * 1.34;
      float wave = sin(x * uFrequency * (2.8 + 0.22 * layer) + phase);
      wave += 0.28 * sin(x * uFrequency * 6.1 - phase * 0.71 + layer);
      float center = 0.21 + x * 0.27 + (layer - 2.0) * 0.073;
      center += 0.13 * uAmplitude * wave + (drift - 0.5) * uNoise * 0.09;
      center += 0.065 * sin(phase * 0.57);
      float distance = p.y - center;
      float width = (0.042 + 0.013 * layer) * (0.57 + uBlur * 0.72);
      float coreOffset = distance / width;
      float hazeOffset = (distance + 0.034) / (width * 2.85);
      float narrow = exp(-coreOffset * coreOffset);
      float haze = exp(-hazeOffset * hazeOffset);
      float folds = 0.74 + 0.26 * sin(x * 10.5 + phase + detail * 2.0);
      float hue = 0.16 + layer * 0.17 + 0.14 * sin(x * 3.2 - phase * 0.65);
      light += palette(hue) * (narrow * 0.42 + haze * 0.23) * folds;
    }

    float edge = smoothstep(0.0, 0.55, uv.y);
    float vignette = 1.0 - 0.47 * smoothstep(0.2, 0.78, length((uv - vec2(0.54, 0.71)) * vec2(1.0, 0.76)));
    vec3 color = uBackground + (1.0 - exp(-light * uIntensity)) * edge * vignette;
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
    gl_FragColor.rgb += (hash(gl_FragCoord.xy) - 0.5) * 0.034 * uNoise * (0.25 + 0.75 * edge);
  }
`;
