import { useEffect, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import './Glass3D.css';

interface CrystalSculptureProps {
  variant?: 'prism' | 'torus' | 'orbit';
  className?: string;
  height?: number | string;
  primaryColor?: string;
  accentColor?: string;
}

/**
 * Interactive Three.js 3D frosted-glass geometric sculpture with Fresnel rim lighting
 * and pointer-reactive rotation. Zero static images.
 */
export function CrystalSculpture3D({
  variant = 'prism',
  className = '',
  height = 190,
  primaryColor = '#8AB4E8',
  accentColor = '#9B8AEF',
}: CrystalSculptureProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    } catch {
      return;
    }
    renderer.setClearColor(0x000000, 0);
    const canvas = renderer.domElement;
    canvas.className = 'glass3d-canvas';
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50);
    camera.position.set(0, 0, 5.2);

    const group = new THREE.Group();
    scene.add(group);

    // Lighting for 3D glass depth (warm champagne + soft ivory + rose-bronze rim)
    const ambient = new THREE.AmbientLight(0xf4f1ea, 0.7);
    const keyLight = new THREE.DirectionalLight(new THREE.Color(primaryColor), 2.4);
    keyLight.position.set(3.5, 4, 4);
    const rimLight = new THREE.DirectionalLight(new THREE.Color(accentColor), 1.8);
    rimLight.position.set(-4, -2.5, 2.5);
    const topLight = new THREE.PointLight(0xffffff, 1.4, 15);
    topLight.position.set(0, 3.5, 2);
    scene.add(ambient, keyLight, rimLight, topLight);

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#221f1c'),
      emissive: new THREE.Color(primaryColor).multiplyScalar(0.08),
      roughness: 0.14,
      metalness: 0.15,
      transmission: 0.55,
      thickness: 1.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      ior: 1.45,
      transparent: true,
      opacity: 0.92,
    });

    const wireMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(primaryColor),
      wireframe: true,
      transparent: true,
      opacity: 0.24,
    });

    const ringMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(primaryColor),
      roughness: 0.22,
      metalness: 0.85,
      transparent: true,
      opacity: 0.72,
    });

    const disposables: { dispose: () => void }[] = [glassMat, wireMat, ringMat];

    if (variant === 'torus') {
      const geo = new THREE.TorusKnotGeometry(0.92, 0.28, 128, 24);
      const wireGeo = new THREE.TorusKnotGeometry(0.94, 0.29, 48, 12);
      disposables.push(geo, wireGeo);
      group.add(new THREE.Mesh(geo, glassMat));
      group.add(new THREE.Mesh(wireGeo, wireMat));
    } else if (variant === 'orbit') {
      const coreGeo = new THREE.OctahedronGeometry(0.82, 1);
      const ring1Geo = new THREE.TorusGeometry(1.38, 0.028, 16, 80);
      const ring2Geo = new THREE.TorusGeometry(1.68, 0.02, 16, 96);
      disposables.push(coreGeo, ring1Geo, ring2Geo);
      group.add(new THREE.Mesh(coreGeo, glassMat));
      group.add(new THREE.Mesh(coreGeo, wireMat));
      const r1 = new THREE.Mesh(ring1Geo, ringMat);
      r1.rotation.set(Math.PI / 3, 0.4, 0);
      const r2 = new THREE.Mesh(ring2Geo, ringMat);
      r2.rotation.set(-Math.PI / 4, -0.5, 0.3);
      group.add(r1, r2);
    } else {
      const coreGeo = new THREE.IcosahedronGeometry(1.08, 0);
      const innerGeo = new THREE.OctahedronGeometry(0.58, 0);
      const ringGeo = new THREE.TorusGeometry(1.52, 0.024, 16, 80);
      disposables.push(coreGeo, innerGeo, ringGeo);
      group.add(new THREE.Mesh(coreGeo, glassMat));
      group.add(new THREE.Mesh(coreGeo, wireMat));
      const inner = new THREE.Mesh(innerGeo, ringMat);
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.set(Math.PI / 2.6, 0.3, 0);
      group.add(inner, ring);
    }

    // Subtle 3D floating dust motes
    const moteCount = 42;
    const motePositions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 1.65 + Math.random() * 1.1;
      motePositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      motePositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      motePositions[i * 3 + 2] = r * Math.cos(phi);
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
    const moteMat = new THREE.PointsMaterial({
      color: new THREE.Color(primaryColor),
      size: 0.045,
      transparent: true,
      opacity: 0.65,
    });
    disposables.push(moteGeo, moteMat);
    group.add(new THREE.Points(moteGeo, moteMat));

    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = true;
    let raf = 0;
    let prev = 0;
    let targetX = 0;
    let targetY = 0;

    const renderFrame = (now: number) => {
      if (!visible) return;
      const dt = prev ? Math.min(0.05, (now - prev) / 1000) : 0;
      prev = now;
      if (!motion.matches) {
        group.rotation.y += dt * 0.42;
        group.rotation.x += (targetY * 0.45 - group.rotation.x) * Math.min(1, dt * 4.5);
        group.rotation.z += (targetX * 0.25 - group.rotation.z) * Math.min(1, dt * 4.5);
      }
      renderer.render(scene, camera);
      if (!motion.matches) raf = requestAnimationFrame(renderFrame);
    };

    const restart = () => {
      cancelAnimationFrame(raf);
      prev = 0;
      if (visible) raf = requestAnimationFrame(renderFrame);
    };

    const resizeObserver = new ResizeObserver(() => {
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      renderer.render(scene, camera);
    });

    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) restart();
      else cancelAnimationFrame(raf);
    });

    const onMove = (e: PointerEvent) => {
      if (motion.matches || e.pointerType === 'touch') return;
      const rect = host.getBoundingClientRect();
      targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    const onLeave = () => { targetX = 0; targetY = 0; };

    resizeObserver.observe(host);
    visibilityObserver.observe(host);
    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerleave', onLeave);
    motion.addEventListener('change', restart);
    restart();

    return () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      motion.removeEventListener('change', restart);
      disposables.forEach(d => d.dispose());
      renderer.dispose();
      canvas.remove();
    };
  }, [variant, primaryColor, accentColor]);

  return (
    <div
      ref={hostRef}
      className={`glass3d-sculpture ${className}`}
      style={{ height: typeof height === 'number' ? `${height}px` : height }}
      aria-hidden="true"
    />
  );
}

/**
 * Interactive 3D perspective tilt + specular glass sheen wrapper.
 */
export function GlassCard3D({
  children,
  className = '',
  intensity = 6,
}: {
  children: ReactNode;
  className?: string;
  intensity?: number;
}) {
  const cardRef = useRef<HTMLDivElement>(null);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const node = cardRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * intensity;
    const ry = (px - 0.5) * intensity;
    node.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
    node.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
    node.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`);
    node.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`);
  };

  const handleLeave = () => {
    const node = cardRef.current;
    if (!node) return;
    node.style.setProperty('--rx', '0deg');
    node.style.setProperty('--ry', '0deg');
  };

  return (
    <div
      ref={cardRef}
      className={`glass3d-tilt ${className}`}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
    >
      {children}
    </div>
  );
}
