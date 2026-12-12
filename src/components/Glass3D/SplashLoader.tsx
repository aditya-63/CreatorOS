import { useEffect, useRef, useState } from 'react';
import { Circles } from '../Circles';
import { StippleType, type StippleTypeHandle } from '../StippleType';

const PORTRAITS = ['sienna', 'indigo', 'olive', 'silver', 'ochre', 'rose', 'teal', 'pearl'];
const PHOTO_ROWS = [6, 9, 13, 17, 21, 25, 29].map((count, orbit) =>
  Array.from({ length: count }, (_, index) =>
    `${import.meta.env.BASE_URL}circles/portrait-${PORTRAITS[(orbit + index) % PORTRAITS.length]}.webp`),
);

const PLATFORMS = [
  {
    id: 'instagram',
    name: 'Instagram',
    accent: 'rgba(225, 48, 108, 0.34)',
    icon: (
      <svg viewBox="0 0 24 24" width="54" height="54" fill="none" stroke="url(#ig-grad)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <defs>
          <linearGradient id="ig-grad" x1="2" y1="22" x2="22" y2="2" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#feda75" />
            <stop offset="35%" stopColor="#fa7e1e" />
            <stop offset="68%" stopColor="#d62976" />
            <stop offset="100%" stopColor="#962fbf" />
          </linearGradient>
        </defs>
        <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
        <circle cx="12" cy="12" r="4.2" />
        <circle cx="17.5" cy="6.5" r="1.1" fill="url(#ig-grad)" stroke="none" />
      </svg>
    ),
  },
  {
    id: 'youtube',
    name: 'YouTube',
    accent: 'rgba(255, 36, 36, 0.32)',
    icon: (
      <svg viewBox="0 0 24 24" width="58" height="58" aria-hidden="true">
        <rect x="2" y="4.5" width="20" height="15" rx="4.2" fill="#ff1e1e" />
        <path d="M10 9.2v5.6l5-2.8-5-2.8Z" fill="#ffffff" />
      </svg>
    ),
  },
  {
    id: 'x',
    name: 'X',
    accent: 'rgba(247, 244, 236, 0.24)',
    icon: (
      <svg viewBox="0 0 24 24" width="50" height="50" fill="#f7f4ec" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
      </svg>
    ),
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    accent: 'rgba(37, 244, 238, 0.28)',
    icon: (
      <svg viewBox="0 0 24 24" width="52" height="52" aria-hidden="true">
        <path d="M16.5 3c.4 2.2 1.8 3.8 4 4.1v2.9a7 7 0 0 1-4-1.3v6.2a5.8 5.8 0 1 1-5-5.7v3a2.8 2.8 0 1 0 2 2.7V3h3Z" fill="#25f4ee" transform="translate(-0.7, -0.5)" opacity="0.85" />
        <path d="M16.5 3c.4 2.2 1.8 3.8 4 4.1v2.9a7 7 0 0 1-4-1.3v6.2a5.8 5.8 0 1 1-5-5.7v3a2.8 2.8 0 1 0 2 2.7V3h3Z" fill="#fe2c55" transform="translate(0.7, 0.5)" opacity="0.85" />
        <path d="M16.5 3c.4 2.2 1.8 3.8 4 4.1v2.9a7 7 0 0 1-4-1.3v6.2a5.8 5.8 0 1 1-5-5.7v3a2.8 2.8 0 1 0 2 2.7V3h3Z" fill="#ffffff" />
      </svg>
    ),
  },
] as const;

function SpaceStarfield() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const stars = Array.from({ length: 135 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.45 + Math.random() * 1.15,
      alpha: 0.25 + Math.random() * 0.65,
      speed: 0.6 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2,
      driftX: (Math.random() - 0.5) * 0.004,
      driftY: (Math.random() - 0.5) * 0.004,
      tint: Math.random() > 0.78 ? '#9B8AEF' : '#F2F4F7',
    }));

    let raf = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, width, height);

      for (const s of stars) {
        const px = ((s.x + (reduced ? 0 : s.driftX * t)) % 1 + 1) % 1 * width;
        const py = ((s.y + (reduced ? 0 : s.driftY * t)) % 1 + 1) % 1 * height;
        const twinkle = reduced ? 1 : 0.45 + 0.55 * Math.sin(t * s.speed + s.phase);
        ctx.globalAlpha = s.alpha * twinkle;
        ctx.fillStyle = s.tint;
        ctx.beginPath();
        ctx.arc(px, py, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (!reduced) raf = requestAnimationFrame(draw);
    };

    window.addEventListener('resize', resize);
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="splash-stars" aria-hidden="true" />;
}

export function SplashLoader({
  ready,
  theme,
  onDone,
}: {
  ready: boolean;
  theme: string;
  onDone: () => void;
}) {
  const stippleRef = useRef<StippleTypeHandle>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const [logoIndex, setLogoIndex] = useState(0);
  const [phase, setPhase] = useState<'device' | 'zooming' | 'circles'>('device');
  const [minElapsed, setMinElapsed] = useState(false);
  const [fading, setFading] = useState(false);

  // Cycle Instagram -> YouTube -> X -> TikTok one by one, then zoom through the 3D device screen
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setLogoIndex(PLATFORMS.length - 1);
      setPhase('circles');
      setMinElapsed(true);
      return;
    }

    const stepMs = 1250;
    let current = 0;
    let zoomTimer = 0;
    const logoTimer = window.setInterval(() => {
      current += 1;
      if (current < PLATFORMS.length) {
        setLogoIndex(current);
      } else {
        window.clearInterval(logoTimer);
        setPhase('zooming');
        zoomTimer = window.setTimeout(() => {
          setPhase('circles');
        }, 850);
      }
    }, stepMs);

    return () => {
      window.clearInterval(logoTimer);
      window.clearTimeout(zoomTimer);
    };
  }, []);

  // Subtle ink drop on stipple text while in device phase
  useEffect(() => {
    if (phase !== 'device') return;
    const x = 0.2 + (logoIndex / Math.max(1, PLATFORMS.length - 1)) * 0.6;
    stippleRef.current?.drop(x, 0.52, 0.07);
  }, [logoIndex, phase]);

  // Hold photo circles briefly after zooming through the device screen
  useEffect(() => {
    if (phase !== 'circles') return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setMinElapsed(true), reduced ? 80 : 1700);
    return () => window.clearTimeout(timer);
  }, [phase]);

  // Trigger smooth fade-out once workspace is ready and both stages complete
  useEffect(() => {
    if (!ready || !minElapsed || fading) return;
    setFading(true);
  }, [ready, minElapsed, fading]);

  useEffect(() => {
    if (!fading) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(onDone, reduced ? 50 : 800);
    return () => window.clearTimeout(timer);
  }, [fading, onDone]);

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== 'device' || !overlayRef.current) return;
    const rect = overlayRef.current.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    overlayRef.current.style.setProperty('--tilt-y', `${(14 + nx * 12).toFixed(2)}deg`);
    overlayRef.current.style.setProperty('--tilt-x', `${(6 - ny * 10).toFixed(2)}deg`);
    overlayRef.current.style.setProperty('--glare-x', `${(50 + nx * 24).toFixed(1)}%`);
  };

  const handlePointerLeave = () => {
    if (!overlayRef.current) return;
    overlayRef.current.style.setProperty('--tilt-y', '14deg');
    overlayRef.current.style.setProperty('--tilt-x', '6deg');
    overlayRef.current.style.setProperty('--glare-x', '50%');
  };

  const handleDeviceClick = () => {
    if (phase !== 'device') return;
    if (logoIndex < PLATFORMS.length - 1) {
      setLogoIndex(prev => Math.min(PLATFORMS.length - 1, prev + 1));
    } else {
      setPhase('zooming');
      window.setTimeout(() => setPhase('circles'), 850);
    }
  };

  const isLight = theme === 'light';
  const activePlatform = PLATFORMS[logoIndex];

  return (
    <div
      ref={overlayRef}
      className={`splash-overlay ${fading ? 'splash-fading' : ''}`}
      role="status"
      aria-label="Loading CreatorOS workspace"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <SpaceStarfield />

      <div
        className={`splash-intro-stage ${
          phase === 'zooming'
            ? 'splash-intro-zooming'
            : phase === 'circles'
              ? 'splash-intro-exit'
              : ''
        }`}
      >
        <div className="splash-device-half">
          <div
            className="splash-device-3d"
            onClick={handleDeviceClick}
            title="Click to cycle or enter"
          >
            <div className="splash-device-frame">
              <div className="splash-device-buttons-left" />
              <div className="splash-device-buttons-right" />
              <div className="splash-device-screen">
                <div className="splash-device-island" />
                <div className="splash-device-glare" />
                <div
                  key={activePlatform.id}
                  className="splash-device-logo"
                  style={{ ['--platform-glow' as string]: activePlatform.accent }}
                >
                  <div className="splash-device-icon-ring">
                    {activePlatform.icon}
                  </div>
                  <span className="splash-device-name">{activePlatform.name}</span>
                </div>
                <div className="splash-device-dots">
                  {PLATFORMS.map((platform, idx) => (
                    <span
                      key={platform.id}
                      className={`splash-device-dot ${idx === logoIndex ? 'is-active' : idx < logoIndex ? 'is-done' : ''}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="splash-text-half">
          <StippleType
            ref={stippleRef}
            text="CreatorOS"
            colors={['#8AB4E8', '#9B8AEF']}
            baseColor="#F2F4F7"
            fontSize={72}
            fontWeight={700}
            letterSpacing={0.04}
            grain={0.45}
            dotSize={1.1}
            intro={true}
            introDuration={1.1}
            interactive={true}
            dropInk={true}
            stirStrength={0.95}
            className="splash-stipple-hero"
          />
        </div>
      </div>

      <div
        className={`splash-core-wrap ${
          phase === 'circles'
            ? 'splash-core-visible'
            : phase === 'zooming'
              ? 'splash-core-entering'
              : 'splash-core-hidden'
        }`}
        aria-hidden="true"
      >
        <Circles
          width="100%"
          height="100%"
          rows={PHOTO_ROWS}
          circleSize={96}
          baseRadius={155}
          orbitGap={165}
          rotationDuration={20}
          rowDelay={0.5}
          showPaths={true}
          direction="clockwise"
          alternateDirection={true}
          strokeColor={isLight ? 'rgba(88, 105, 136, 0.35)' : 'rgba(173, 175, 172, 0.38)'}
          strokeWidth={1.8}
          backgroundColor="transparent"
          ripple={false}
          className="splash-core-canvas"
        />
      </div>
    </div>
  );
}
