import { marbleWeights } from '../engine/marbling-engine';
import { rgb } from '../utils/color';
import { mix } from '../utils/math';
import type { Frame } from './shader-renderer';

export function createCanvasRenderer() {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) return;
  const ctx = context;
  const texture = document.createElement('canvas');
  const textureContext = texture.getContext('2d');
  if (!textureContext) return;
  const ink = textureContext;
  let mask: HTMLCanvasElement;
  let width = 1;
  let height = 1;

  return {
    canvas,
    animated: false,
    resize(w: number, h: number, pixelRatio: number) {
      width = w;
      height = h;
      canvas.width = Math.max(1, Math.round(w * pixelRatio));
      canvas.height = Math.max(1, Math.round(h * pixelRatio));
    },
    mask(value: HTMLCanvasElement) { mask = value; },
    paint(frame: Frame) {
      if (!mask) return;
      const resolution = Math.min(1, 260 / Math.max(width, height));
      texture.width = Math.max(1, Math.round(width * resolution));
      texture.height = Math.max(1, Math.round(height * resolution));
      const image = ink.createImageData(texture.width, texture.height);
      const colors = [frame.base, ...frame.colors].map(rgb);
      const unit = Math.max(1, frame.layout.fontSize * resolution);
      for (let y = 0; y < texture.height; y++) {
        for (let x = 0; x < texture.width; x++) {
          const [vein, thread] = marbleWeights(x / unit, y / unit, frame.band, frame.waviness);
          const index = (y * texture.width + x) * 4;
          for (let channel = 0; channel < 3; channel++) {
            image.data[index + channel] = Math.round(255 * mix(
              mix(colors[0][channel], colors[1][channel], vein * 0.86), colors[2][channel], thread * 0.78));
          }
          image.data[index + 3] = 255;
        }
      }
      ink.putImageData(image, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(texture, 0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(mask, 0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'source-over';
    },
    dispose() { canvas.remove(); },
  };
}
