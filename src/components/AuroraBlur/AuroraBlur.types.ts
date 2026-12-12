export interface AuroraBlurProps {
  width?: number | string;
  height?: number | string;
  colors?: string[];
  /** Time multiplier. Set to zero to freeze motion and pointer response. */
  speed?: number;
  intensity?: number;
  blur?: number;
  waveFrequency?: number;
  waveAmplitude?: number;
  noiseIntensity?: number;
  backgroundColor?: string;
  interactive?: boolean;
  mouseInfluence?: number;
  className?: string;
}
