import type { CirclesAnimation, CirclesProps } from './Circles.types';

const turn = Math.PI * 2;
const goldenAngle = Math.PI * (3 - Math.sqrt(5));
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const circleBackground = '#10101d';

export function circleSettings({
  circleCount = 32, minRadius = 32, maxRadius = 200, gap, strokeColor = '#beb1ff',
  strokeWidth = 1.1, backgroundColor = circleBackground, opacity = 0.85,
  speed = 1, animationType = 'rotate', interactive = true, mouseInfluence = 0.32, ripple = true,
  rows, circleSize = 64, baseRadius = 120, orbitGap = 100, rotationDuration = 20,
  rowDelay = 0.5, showPaths = true, direction = 'clockwise', alternateDirection = false,
}: CirclesProps) {
  const count = Math.round(clamp(circleCount, 0, 360));
  const min = Math.max(0.5, Math.min(minRadius, maxRadius));
  const max = Math.max(min, minRadius, maxRadius);
  const spacing = count > 1 ? Math.min(Math.max(0, gap ?? Infinity), (max - min) / (count - 1)) : 0;
  const rings = Array.from({ length: count }, (_, index) => ({
    radius: min + spacing * index,
    fraction: count > 1 ? index / (count - 1) : 0,
    angle: goldenAngle * index,
    accent: index % 6 === 0,
    direction: index % 2 === 0 ? 1 : -1,
  }));
  return {
    rings, radius: rings.at(-1)?.radius ?? max, animationType, strokeColor, backgroundColor,
    strokeWidth: Math.max(0, strokeWidth), opacity: clamp(opacity, 0, 1), speed: Math.max(0, speed),
    interactive, mouseInfluence: Math.max(0, mouseInfluence), ripple,
    rows, circleSize: Math.max(0, circleSize), baseRadius: Math.max(0, baseRadius),
    orbitGap: Math.max(0, orbitGap), rotationDuration: Math.max(0.1, rotationDuration),
    rowDelay: Math.max(0, rowDelay), showPaths, direction, alternateDirection,
  };
}

export function drawImageOrbits(
  ctx: CanvasRenderingContext2D, width: number, height: number, phases: readonly number[],
  pointer: { x: number; y: number }, settings: ReturnType<typeof circleSettings>,
  images: ReadonlyMap<string, HTMLImageElement>,
) {
  ctx.clearRect(0, 0, width, height);
  const { rows, baseRadius, orbitGap, circleSize, showPaths, strokeWidth, strokeColor, opacity,
    mouseInfluence } = settings;
  if (!rows?.length || opacity === 0) return;
  const diameter = circleSize;
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = Math.max(0.6, strokeWidth);

  rows.forEach((row, index) => {
    const radius = baseRadius + index * orbitGap;
    const parallax = radius * mouseInfluence * 0.08;
    const x = width / 2 + pointer.x * parallax;
    const y = height / 2 + pointer.y * parallax;
    if (showPaths && strokeWidth > 0) {
      ctx.globalAlpha = opacity * 0.48;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, turn);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (diameter <= 0) return;

    const phase = (phases[index] ?? 0) - Math.PI / 2;
    ctx.globalAlpha = opacity;
    row.forEach((url, item) => {
      const angle = phase + item * turn / row.length;
      const cx = x + Math.cos(angle) * radius;
      const cy = y + Math.sin(angle) * radius;
      const image = images.get(url);
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, diameter / 2, 0, turn);
      ctx.clip();
      if (image?.naturalWidth) {
        const size = Math.min(image.naturalWidth, image.naturalHeight);
        ctx.drawImage(image, (image.naturalWidth - size) / 2, (image.naturalHeight - size) / 2,
          size, size, cx - diameter / 2, cy - diameter / 2, diameter, diameter);
      } else {
        ctx.fillStyle = '#ddd5e4';
        ctx.fillRect(cx - diameter / 2, cy - diameter / 2, diameter, diameter);
      }
      ctx.restore();
      ctx.stroke();
    });
  });
  ctx.globalAlpha = 1;
}

type Ring = ReturnType<typeof circleSettings>['rings'][number];

function ringMotion(ring: Ring, time: number, mode: CirclesAnimation) {
  const { fraction, angle, direction } = ring;
  const phase = time * 1.65 - fraction * 9;
  const crest = 0.5 + 0.5 * Math.sin(phase);
  const weight = 0.14 + fraction * 0.86;

  switch (mode) {
    case 'pulse':
      return { angle, orbit: 0.035 * weight, scale: 0.98 + 0.075 * crest, oval: 1, alpha: 0.42 + 0.58 * crest ** 2 };
    case 'expand': {
      const swell = Math.sin(time * 1.13 - fraction * 3.7);
      return { angle, orbit: 0.17 * weight, scale: 0.94 + 0.16 * swell, oval: 1, alpha: 0.73 + 0.24 * swell };
    }
    case 'morph': {
      const twist = time * 0.83 - fraction * 5.4;
      return { angle: angle + twist, orbit: 0.28 * weight, scale: 0.96 + 0.09 * Math.sin(twist), oval: 0.72 + crest * 0.34, alpha: 0.64 + 0.36 * crest };
    }
    case 'rotate':
      return {
        angle: angle + time * (0.21 + 0.14 * fraction) * direction,
        orbit: 0.31 * weight, scale: 1, oval: 1,
        alpha: 0.75 + 0.24 * Math.sin(time * 0.66 + angle),
      };
  }
}

export function drawCircles(
  ctx: CanvasRenderingContext2D, width: number, height: number, time: number,
  pointer: { x: number; y: number }, settings: ReturnType<typeof circleSettings>,
) {
  ctx.clearRect(0, 0, width, height);
  const { rings, radius, opacity, strokeWidth, strokeColor, animationType, mouseInfluence } = settings;
  if (!rings.length || opacity === 0 || strokeWidth === 0) return;
  const scale = Math.min(1, Math.min(width, height) * 0.355 / radius);
  const extent = radius * scale;
  const centerX = width / 2;
  const centerY = height / 2;
  ctx.strokeStyle = strokeColor;
  ctx.fillStyle = strokeColor;

  // Evenly spaced guide orbits anchor the offset circles.
  for (const fraction of [0.27, 0.55, 0.82, 1.22]) {
    ctx.setLineDash([1, 5]);
    ctx.lineWidth = 0.85;
    ctx.globalAlpha = opacity * 0.25;
    ctx.beginPath();
    ctx.arc(centerX, centerY, extent * fraction, 0, turn);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  for (const ring of rings) {
    const style = ringMotion(ring, time, animationType);
    const orbit = extent * style.orbit;
    const parallax = extent * mouseInfluence * (0.13 + ring.fraction * 0.38);
    const x = centerX + Math.cos(style.angle) * orbit + pointer.x * parallax;
    const y = centerY + Math.sin(style.angle) * orbit + pointer.y * parallax;
    const size = ring.radius * scale * style.scale;
    ctx.globalAlpha = opacity * style.alpha * (ring.accent ? 0.76 : 0.36);
    ctx.lineWidth = strokeWidth * (ring.accent ? 1.35 : 0.68 + ring.fraction * 0.42);
    ctx.beginPath();
    ctx.ellipse(x, y, size, size * style.oval, style.angle, 0, turn);
    ctx.stroke();

    if (ring.accent) {
      const phase = (0.32 + ring.fraction * 0.22) * time * ring.direction + ring.angle;
      const px = Math.cos(phase) * size;
      const py = Math.sin(phase) * size * style.oval;
      const dotX = x + px * Math.cos(style.angle) - py * Math.sin(style.angle);
      const dotY = y + px * Math.sin(style.angle) + py * Math.cos(style.angle);
      const dotSize = 1.5 + ring.fraction * 1.5;
      ctx.globalAlpha = opacity * 0.15;
      ctx.beginPath();
      ctx.arc(dotX, dotY, dotSize * 2.7, 0, turn);
      ctx.fill();
      ctx.globalAlpha = opacity * style.alpha;
      ctx.beginPath();
      ctx.arc(dotX, dotY, dotSize, 0, turn);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

export function drawRipple(
  ctx: CanvasRenderingContext2D, x: number, y: number, span: number, progress: number,
  settings: ReturnType<typeof circleSettings>,
) {
  ctx.strokeStyle = settings.strokeColor;
  ctx.lineWidth = Math.max(0.6, settings.strokeWidth);
  for (let index = 0; index < 3; index++) {
    const age = progress - index * 0.12;
    if (age <= 0 || age >= 1) continue;
    ctx.globalAlpha = (1 - age) ** 2 * settings.opacity * 0.6;
    ctx.beginPath();
    ctx.arc(x, y, 2 + span * (1 - (1 - age) ** 2) * 0.44, 0, turn);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
