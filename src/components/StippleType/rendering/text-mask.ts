import { typography, wrap } from '../utils/typography';

export interface MaskLayout {
  fontSize: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface MaskStyle {
  text: string;
  family: string;
  fontSize: number;
  fontWeight: number;
  letterSpacing: number;
  lineHeight: number;
}

export function buildTextMask(
  canvas: HTMLCanvasElement, width: number, height: number, pixelRatio: number, style: MaskStyle,
): MaskLayout {
  canvas.width = Math.max(1, Math.round(width * pixelRatio));
  canvas.height = Math.max(1, Math.round(height * pixelRatio));
  const context = canvas.getContext('2d');
  if (!context) return { fontSize: 1, left: 0, right: width, top: 0, bottom: height };
  const ctx = context;
  ctx.scale(canvas.width / width, canvas.height / height);
  const padding = Math.min(30, width * 0.07, height * 0.09);
  const available = Math.max(1, width - padding * 2);
  const explicit = style.text.replace(/\r\n?/g, '\n').split('\n');
  const leading = Math.max(0.5, style.lineHeight);

  function measure(size: number, allowWrap: boolean) {
    const font = typography(ctx, style.family, style.fontWeight, size, style.letterSpacing);
    const lines = allowWrap ? wrap(explicit, font.width, available) : explicit;
    const metrics = lines.map(line => ({ raw: ctx.measureText(line), width: font.width(line) }));
    const widest = Math.max(0, ...metrics.map(metric => metric.width));
    let top = Infinity;
    let bottom = -Infinity;
    metrics.forEach(({ raw }, index) => {
      const y = index * size * leading;
      top = Math.min(top, y - (raw.actualBoundingBoxAscent || size * 0.74));
      bottom = Math.max(bottom, y + (raw.actualBoundingBoxDescent || size * 0.18));
    });
    return { font, lines, metrics, widest, top, bottom };
  }

  const maximum = Math.max(1, style.fontSize);
  const allowWrap = measure(maximum, false).widest > available * 1.34;
  let min = 1;
  let max = maximum;
  for (let step = 0; step < 14; step++) {
    const size = (min + max) / 2;
    const layout = measure(size, allowWrap);
    if (layout.widest <= available && layout.bottom - layout.top <= height - padding * 2) min = size;
    else max = size;
  }

  const layout = measure(min, allowWrap);
  const baseline = (height - layout.top - layout.bottom) / 2;
  let left = width;
  let right = 0;
  ctx.fillStyle = 'white';
  layout.lines.forEach((line, index) => {
    const { raw, width: lineWidth } = layout.metrics[index];
    const x = (width - lineWidth) / 2;
    layout.font.draw(line, x, baseline + index * min * leading);
    if (line.trim()) {
      left = Math.min(left, x - raw.actualBoundingBoxLeft);
      right = Math.max(right, x + Math.max(lineWidth, raw.actualBoundingBoxRight));
    }
  });
  return {
    fontSize: min, left: Math.min(left, right), right: Math.max(left, right),
    top: baseline + layout.top, bottom: baseline + layout.bottom,
  };
}
