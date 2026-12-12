import { BufferGeometry, CanvasTexture, Float32BufferAttribute, MathUtils, SRGBColorSpace, Vector3 } from 'three';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import atlasUrl from 'world-atlas/land-110m.json?url';
import type { GlobeCoordinates } from './Globe.types';

export function spherical(lat: number, lng: number): Vector3 {
  const phi = MathUtils.degToRad(lat);
  const theta = MathUtils.degToRad(lng);
  return new Vector3(Math.cos(phi) * Math.sin(theta), Math.sin(phi), Math.cos(phi) * Math.cos(theta));
}

export function geographic(vector: Vector3): GlobeCoordinates {
  return {
    lat: MathUtils.radToDeg(Math.asin(MathUtils.clamp(vector.y / vector.length(), -1, 1))),
    lng: MathUtils.radToDeg(Math.atan2(vector.x, vector.z)),
  };
}

type LandMask = (lat: number, lng: number) => boolean;
let defaultMask: Promise<LandMask> | undefined;

async function readMask(url?: string): Promise<LandMask> {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Unable to initialize land mask');
  const { width, height } = canvas;
  const x = (lng: number) => (lng + 180) * width / 360;
  const y = (lat: number) => (90 - lat) * height / 180;

  if (url) {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.src = url;
    await image.decode();
    context.drawImage(image, 0, 0, width, height);
  } else {
    const response = await fetch(atlasUrl);
    if (!response.ok) throw new Error('Unable to load Earth land boundaries');
    const topology: Topology<{ land: GeometryCollection }> = await response.json();
    const land = feature(topology, topology.objects.land);
    context.fillStyle = '#fff';
    for (const { geometry } of land.features) {
      if (!geometry) continue;
      const polygons = geometry.type === 'MultiPolygon' ? geometry.coordinates
        : geometry.type === 'Polygon' ? [geometry.coordinates] : [];
      for (const polygon of polygons) {
        const path = new Path2D();
        for (const ring of polygon) {
          const [first, ...rest] = ring;
          let previous = first[0];
          let shift = 0;
          path.moveTo(x(previous), y(first[1]));
          for (const [lng, lat] of rest) {
            if (lng - previous > 180) shift -= 360;
            if (lng - previous < -180) shift += 360;
            path.lineTo(x(lng + shift), y(lat));
            previous = lng;
          }
          // A ring that winds around the world encloses a pole.
          if (shift !== 0) {
            const pole = first[1] < 0 ? -90 : 90;
            path.lineTo(x(previous + shift), y(pole));
            path.lineTo(x(first[0]), y(pole));
          }
          path.closePath();
        }
        for (const offset of [-width, 0, width]) {
          context.setTransform(1, 0, 0, 1, offset, 0);
          context.fill(path, 'evenodd');
        }
      }
    }
  }

  const { data } = context.getImageData(0, 0, width, height);
  return (lat, lng) => {
    const index = (Math.min(height - 1, Math.floor(y(lat))) * width
      + Math.min(width - 1, Math.floor(x(lng)))) * 4;
    return data[index + 3] > 100 && Math.max(data[index], data[index + 1], data[index + 2]) > 32;
  };
}

export async function landGeometry(rows: number, url?: string): Promise<BufferGeometry> {
  const isLand = url ? await readMask(url) : await (defaultMask ??= readMask().catch((error: unknown) => {
    defaultMask = undefined;
    throw error;
  }));
  const positions: number[] = [];
  const count = Math.round(MathUtils.clamp(rows, 12, 360));
  for (let row = 0; row < count; row++) {
    const lat = 90 - (row + 0.5) * 180 / count;
    const columns = Math.max(1, Math.round(2 * count * Math.cos(MathUtils.degToRad(lat))));
    for (let column = 0; column < columns; column++) {
      const lng = -180 + (column + (row % 2) * 0.5) * 360 / columns;
      if (isLand(lat, lng)) positions.push(...spherical(lat, lng).multiplyScalar(1.001).toArray());
    }
  }
  return new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3));
}

let defaultEarthTexture: Promise<CanvasTexture> | undefined;

export async function earthColorTexture(): Promise<CanvasTexture> {
  return (defaultEarthTexture ??= (async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Unable to initialize Earth texture');
    const { width, height } = canvas;
    const x = (lng: number) => (lng + 180) * width / 360;
    const y = (lat: number) => (90 - lat) * height / 180;

    // Deep midnight space ocean fill (#030508 -> #0B1220 -> #5F6C7F)
    const ocean = ctx.createLinearGradient(0, 0, 0, height);
    ocean.addColorStop(0, '#0B1220');
    ocean.addColorStop(0.28, '#081224');
    ocean.addColorStop(0.5, '#0c1b33');
    ocean.addColorStop(0.72, '#081224');
    ocean.addColorStop(1, '#030508');
    ctx.fillStyle = ocean;
    ctx.fillRect(0, 0, width, height);

    // Subtle Earth Blue atmospheric ocean sheen
    const sheen = ctx.createRadialGradient(width * 0.45, height * 0.48, 40, width * 0.45, height * 0.48, width * 0.46);
    sheen.addColorStop(0, 'rgba(88, 105, 136, 0.24)');
    sheen.addColorStop(0.55, 'rgba(95, 108, 127, 0.12)');
    sheen.addColorStop(1, 'rgba(3, 5, 8, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, width, height);

    const response = await fetch(atlasUrl);
    if (!response.ok) throw new Error('Unable to load Earth land boundaries');
    const topology: Topology<{ land: GeometryCollection }> = await response.json();
    const land = feature(topology, topology.objects.land);

    const landPath = new Path2D();
    for (const { geometry } of land.features) {
      if (!geometry) continue;
      const polygons = geometry.type === 'MultiPolygon' ? geometry.coordinates
        : geometry.type === 'Polygon' ? [geometry.coordinates] : [];
      for (const polygon of polygons) {
        for (const ring of polygon) {
          const [first, ...rest] = ring;
          let previous = first[0];
          let shift = 0;
          landPath.moveTo(x(previous), y(first[1]));
          for (const [lng, lat] of rest) {
            if (lng - previous > 180) shift -= 360;
            if (lng - previous < -180) shift += 360;
            landPath.lineTo(x(lng + shift), y(lat));
            previous = lng;
          }
          if (shift !== 0) {
            const pole = first[1] < 0 ? -90 : 90;
            landPath.lineTo(x(previous + shift), y(pole));
            landPath.lineTo(x(first[0]), y(pole));
          }
          landPath.closePath();
        }
      }
    }

    // Fill continents in Cosmic Slate / Midnight Earth tone with coastal Atmospheric Blue edge
    ctx.save();
    for (const offset of [-width, 0, width]) {
      ctx.setTransform(1, 0, 0, 1, offset, 0);
      ctx.fillStyle = '#151e30';
      ctx.fill(landPath, 'evenodd');
      ctx.strokeStyle = 'rgba(138, 180, 232, 0.22)';
      ctx.lineWidth = 1.6;
      ctx.stroke(landPath);
    }
    ctx.restore();

    // Clip to land and paint golden city-light clusters (#C5AA85 & #E5C995)
    ctx.save();
    ctx.clip(landPath, 'evenodd');
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const hubs: [number, number, number][] = [
      [35.68, 139.65, 52], [37.57, 126.98, 38], [31.23, 121.47, 50], [22.32, 114.17, 40],
      [19.08, 72.88, 54], [28.61, 77.21, 48], [13.08, 80.27, 34], [1.35, 103.82, 34],
      [-6.2, 106.85, 36], [-33.87, 151.21, 30], [25.2, 55.27, 36], [51.51, -0.13, 46],
      [48.86, 2.35, 44], [52.52, 13.41, 40], [41.9, 12.5, 36], [40.42, -3.7, 32],
      [55.76, 37.62, 42], [40.71, -74.01, 56], [34.05, -118.24, 52], [41.88, -87.63, 44],
      [29.76, -95.37, 38], [19.43, -99.13, 38], [-23.55, -46.63, 44], [-34.6, -58.38, 34],
      [30.04, 31.24, 36], [-26.2, 28.05, 28], [6.52, 3.38, 30],
    ];
    for (const [lat, lng, spread] of hubs) {
      const hx = x(lng);
      const hy = y(lat);
      const glow = ctx.createRadialGradient(hx, hy, 1, hx, hy, spread * 1.45);
      glow.addColorStop(0, 'rgba(229, 201, 149, 0.52)');
      glow.addColorStop(0.45, 'rgba(197, 170, 133, 0.22)');
      glow.addColorStop(1, 'rgba(197, 170, 133, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(hx, hy, spread * 1.45, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < 42; i++) {
        const px = hx + (rand() - 0.5) * spread * 1.8;
        const py = hy + (rand() - 0.5) * spread * 1.3;
        const r = 0.6 + rand() * 1.7;
        ctx.fillStyle = rand() > 0.35 ? 'rgba(229, 201, 149, 0.85)' : 'rgba(197, 170, 133, 0.72)';
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (let i = 0; i < 1600; i++) {
      const px = rand() * width;
      const py = height * (0.14 + rand() * 0.68);
      ctx.fillStyle = rand() > 0.5 ? 'rgba(229, 201, 149, 0.42)' : 'rgba(197, 170, 133, 0.32)';
      ctx.fillRect(px, py, 1.4, 1.4);
    }
    ctx.restore();

    // Soft atmospheric Cloud Silver wisps (#919491 / #ADAFAC)
    ctx.save();
    for (let i = 0; i < 55; i++) {
      const cx = (i * 193) % width;
      const cy = height * (0.12 + ((i * 71) % 76) / 100);
      const rx = 50 + (i % 5) * 32;
      const ry = 8 + (i % 3) * 6;
      const cloud = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
      cloud.addColorStop(0, 'rgba(173, 175, 172, 0.14)');
      cloud.addColorStop(0.6, 'rgba(145, 148, 145, 0.06)');
      cloud.addColorStop(1, 'rgba(145, 148, 145, 0)');
      ctx.fillStyle = cloud;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, (i % 7 - 3) * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  })().catch((error: unknown) => {
    defaultEarthTexture = undefined;
    throw error;
  }));
}

export function routeGeometry(segments: number): BufferGeometry {
  const start = spherical(MathUtils.randFloat(-52, 68), MathUtils.randFloat(-180, 180));
  const east = new Vector3(start.z, 0, -start.x).normalize();
  const north = new Vector3().crossVectors(start, east);
  const bearing = Math.random() * Math.PI * 2;
  const tangent = east.multiplyScalar(Math.cos(bearing)).addScaledVector(north, Math.sin(bearing));
  const angle = MathUtils.randFloat(0.38, 1.5);
  const positions: number[] = [];
  const progress: number[] = [];
  for (let index = 0; index <= segments; index++) {
    const t = index / segments;
    const radius = 1.01 + Math.sin(t * Math.PI) * angle * 0.26;
    const point = start.clone().multiplyScalar(Math.cos(t * angle))
      .addScaledVector(tangent, Math.sin(t * angle)).multiplyScalar(radius);
    positions.push(...point.toArray());
    progress.push(t);
  }
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('progress', new Float32BufferAttribute(progress, 1));
}
