export type CirclesAnimation = 'rotate' | 'pulse' | 'expand' | 'morph';

export interface CirclesProps {
  /** Image URLs grouped by orbit, starting with the innermost orbit. */
  rows?: readonly (readonly string[])[];
  circleSize?: number;
  baseRadius?: number;
  orbitGap?: number;
  rotationDuration?: number;
  rowDelay?: number;
  showPaths?: boolean;
  direction?: 'clockwise' | 'counterclockwise';
  alternateDirection?: boolean;
  width?: number | string;
  height?: number | string;
  circleCount?: number;
  minRadius?: number;
  maxRadius?: number;
  strokeWidth?: number;
  strokeColor?: string;
  backgroundColor?: string;
  opacity?: number;
  /** Playback multiplier. Zero freezes the composition. */
  speed?: number;
  animationType?: CirclesAnimation;
  /** Spacing between ring radii in composition pixels. */
  gap?: number;
  interactive?: boolean;
  mouseInfluence?: number;
  ripple?: boolean;
  className?: string;
}
