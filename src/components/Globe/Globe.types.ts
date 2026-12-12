export interface GlobeCoordinates {
  lat: number;
  lng: number;
}

export interface GlobeMarker {
  id: string;
  lat: number;
  lng: number;
  label: string;
  color?: string;
}

export interface GlobeProps {
  width?: number | string;
  height?: number | string;
  primaryColor?: string;
  neutralColor?: string;
  atmosphereColor?: string;
  showAtmosphere?: boolean;
  autoRotateSpeed?: number;
  enableZoom?: boolean;
  interactive?: boolean;
  arcCount?: number;
  /** Average time between route replacements, in milliseconds. */
  arcInterval?: number;
  /** Travel time per dash, in milliseconds. */
  arcAnimationDuration?: number;
  cameraAltitude?: number;
  pointSize?: number;
  pointResolution?: number;
  atmosphereAltitude?: number;
  globeOpacity?: number;
  landDotRows?: number;
  /** Equirectangular mask: light land on black or transparent water. */
  landMapUrl?: string;
  markers?: GlobeMarker[];
  focusTarget?: GlobeCoordinates | null;
  selectedMarkerId?: string | null;
  className?: string;
  onReady?: () => void;
  onGlobeClick?: (coords: GlobeCoordinates, event: MouseEvent) => void;
  onMarkerClick?: (marker: GlobeMarker) => void;
}
