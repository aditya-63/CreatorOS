import { useEffect, useRef } from 'react';
import { Globe as ThreeGlobe, type GlobeCoordinates, type GlobeMarker } from './components/Globe';

const radians = Math.PI / 180;
type Point = [number, number];

export function Globe({
  wire,
  markers,
  focusTarget,
  selectedMarkerId,
  onMarkerClick,
}: {
  selected?: string;
  active?: string[];
  connections?: boolean;
  wire?: boolean;
  markers?: GlobeMarker[];
  focusTarget?: GlobeCoordinates | null;
  selectedMarkerId?: string | null;
  onMarkerClick?: (marker: GlobeMarker) => void;
}) {
  return (
    <div className={wire ? 'globe-wrap wire' : 'globe-wrap'} data-effect="globe" aria-hidden={wire ? 'true' : undefined}>
      <ThreeGlobe
        width="100%"
        height="100%"
        primaryColor="#8AB4E8"
        neutralColor="#5F6C7F"
        atmosphereColor="#586988"
        showAtmosphere={true}
        autoRotateSpeed={wire ? 0.55 : 0.38}
        enableZoom={!wire}
        interactive={!wire}
        arcCount={wire ? 12 : 28}
        arcInterval={2000}
        arcAnimationDuration={2200}
        cameraAltitude={wire ? 2.45 : 2.35}
        pointSize={wire ? 1.8 : 0}
        landDotRows={wire ? 90 : 120}
        globeOpacity={0.94}
        markers={markers}
        focusTarget={focusTarget}
        selectedMarkerId={selectedMarkerId}
        onMarkerClick={onMarkerClick}
      />
    </div>
  );
}

export function Gyroscope() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current!;
    const canMove = matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)');
    const area = node.parentElement!;
    let previous: Point | undefined, angle = -45, timer = 0;
    const move = (event: PointerEvent) => {
      if (!canMove.matches || event.pointerType === 'touch') return;
      const rect = area.getBoundingClientRect();
      const point: Point = [event.clientX, event.clientY];
      const delta: Point = previous ? [point[0] - previous[0], point[1] - previous[1]] : [0, 0];
      const distance = Math.hypot(...delta);
      if (distance > 2) {
        const direction = Math.atan2(delta[1], delta[0]) / radians;
        angle += ((direction - angle + 540) % 360 + 360) % 360 - 180;
      }
      previous = point;
      area.classList.add('custom-gyroscope');
      node.style.transform = 'translate3d(' + (point[0] - rect.left) + 'px,' + (point[1] - rect.top) + 'px,0)';
      node.style.setProperty('--pointer-angle', angle + 'deg');
      node.style.setProperty('--pointer-stretch', String(1 + Math.min(.28, distance / 110)));
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        angle += ((-45 - angle + 540) % 360 + 360) % 360 - 180;
        node.style.setProperty('--pointer-angle', angle + 'deg');
        node.style.setProperty('--pointer-stretch', '1');
      }, 230);
    };
    const hide = () => { area.classList.remove('custom-gyroscope'); previous = undefined; };
    const pulse = () => {
      if (!area.classList.contains('custom-gyroscope')) return;
      const ring = node.querySelector('i');
      ring?.getAnimations().forEach(animation => animation.cancel());
      ring?.animate([{ opacity: .85, transform: 'scale(.5)' }, { opacity: 0, transform: 'scale(2)' }], { duration: 430, easing: 'ease-out' });
    };
    area.addEventListener('pointermove', move); area.addEventListener('pointerleave', hide);
    area.addEventListener('pointerdown', pulse); canMove.addEventListener('change', hide);
    return () => {
      area.removeEventListener('pointermove', move); area.removeEventListener('pointerleave', hide);
      area.removeEventListener('pointerdown', pulse); canMove.removeEventListener('change', hide); window.clearTimeout(timer);
    };
  }, []);
  return <div className="gyroscope" data-effect="gyroscope-cursor" ref={ref} aria-hidden="true"><i /><svg viewBox="-5 -10 27 20" width="26" height="21"><path d="M0 0 -3-7 17 0 -3 7Z" /></svg></div>;
}
