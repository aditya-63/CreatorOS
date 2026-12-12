import type { CSSProperties, ReactNode, Ref } from 'react';

export interface StipplePoint {
  x: number;
  y: number;
}

export interface StippleTypeHandle {
  /** Coordinates are fractions of the preview width and height. */
  drop: (x: number, y: number, size?: number) => void;
  /** Coordinates are fractions of the preview. Duration is in seconds. */
  stir: (from: StipplePoint, to: StipplePoint, duration?: number) => void;
  replay: () => void;
}

export interface StippleTypeProps {
  text?: string;
  colors?: [string, string];
  baseColor?: string;
  bandSize?: number;
  waviness?: number;
  grain?: number;
  grainSize?: number;
  dotSize?: number;
  current?: number;
  fontFamily?: string;
  fontWeight?: number;
  fontSize?: number;
  letterSpacing?: number;
  lineHeight?: number;
  interactive?: boolean;
  stirStrength?: number;
  stirRadius?: number;
  dropInk?: boolean;
  dropSize?: number;
  viscosity?: number;
  memory?: number;
  intro?: boolean;
  introDuration?: number;
  paused?: boolean;
  quality?: number;
  ref?: Ref<StippleTypeHandle>;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}
