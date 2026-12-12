import { Color, SRGBColorSpace } from 'three';

export function rgb(color: string): [number, number, number] {
  const parsed = new Color().setStyle(color);
  const value = parsed.getRGB({ r: 0, g: 0, b: 0 }, SRGBColorSpace);
  return [value.r, value.g, value.b];
}
