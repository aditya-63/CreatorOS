const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

export const graphemes = (value: string) => Array.from(segmenter.segment(value), part => part.segment);

export function typography(
  ctx: CanvasRenderingContext2D, family: string, weight: number, size: number, spacing: number,
) {
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textBaseline = 'alphabetic';
  const nativeSpacing = Reflect.has(ctx, 'letterSpacing');
  if (nativeSpacing) ctx.letterSpacing = `${spacing * size}px`;

  function width(value: string) {
    return ctx.measureText(value).width + (nativeSpacing ? 0 : Math.max(0, graphemes(value).length - 1) * spacing * size);
  }

  return {
    width,
    draw(value: string, x: number, y: number) {
      if (nativeSpacing || spacing === 0) {
        ctx.fillText(value, x, y);
        return;
      }
      for (const glyph of graphemes(value)) {
        ctx.fillText(glyph, x, y);
        x += ctx.measureText(glyph).width + spacing * size;
      }
    },
  };
}

export function wrap(lines: string[], width: (text: string) => number, available: number) {
  return lines.flatMap(line => {
    if (!line.trim() || width(line) <= available) return [line];
    const output: string[] = [];
    let row = '';
    for (const word of line.trim().split(/\s+/)) {
      const combined = row ? `${row} ${word}` : word;
      if (width(combined) <= available) {
        row = combined;
        continue;
      }
      if (row) output.push(row);
      row = '';
      if (width(word) <= available) {
        row = word;
        continue;
      }
      for (const glyph of graphemes(word)) {
        if (row && width(row + glyph) > available) {
          output.push(row);
          row = '';
        }
        row += glyph;
      }
    }
    output.push(row);
    return output;
  });
}
