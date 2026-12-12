import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Full-screen Three.js 3D Cosmic Singularity Universe inspired by singularitygroup.nl/en/:
 * Rotating event-horizon core, golden accretion disk, cosmic violet nebula dust, and deep starfield.
 */
export function SingularityUniverse3D({ theme = 'dark' }: { theme?: string }) {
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

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 120);
    camera.position.set(0, 1.1, 9.5);

    const universe = new THREE.Group();
    universe.position.set(-1.1, 0.25, -2.5);
    universe.rotation.set(0.32, 0.1, -0.18);
    scene.add(universe);

    const disposables: { dispose: () => void }[] = [];

    // 1. Deep-space starfield
    const starCount = 1100;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    const cStarWhite = new THREE.Color(theme === 'light' ? '#0B1220' : '#F2F4F7');
    const cStarGold = new THREE.Color(theme === 'light' ? '#3b6ea8' : '#8AB4E8');
    const cStarViolet = new THREE.Color(theme === 'light' ? '#6d5ce0' : '#9B8AEF');

    for (let i = 0; i < starCount; i++) {
      const r = 10 + Math.random() * 38;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      starPos[i * 3 + 2] = r * Math.cos(phi);

      const pick = Math.random();
      const col = pick > 0.82 ? cStarGold : pick > 0.6 ? cStarViolet : cStarWhite;
      starCol[i * 3] = col.r;
      starCol[i * 3 + 1] = col.g;
      starCol[i * 3 + 2] = col.b;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.075,
      vertexColors: true,
      transparent: true,
      opacity: theme === 'light' ? 0.35 : 0.78,
      depthWrite: false,
    });
    disposables.push(starGeo, starMat);
    scene.add(new THREE.Points(starGeo, starMat));

    // 2. Event Horizon Core + Einstein Ring
    const coreGeo = new THREE.SphereGeometry(1.12, 48, 48);
    const coreMat = new THREE.MeshBasicMaterial({
      color: theme === 'light' ? '#0B1220' : '#030508',
    });
    const einsteinGeo = new THREE.TorusGeometry(1.22, 0.032, 20, 120);
    const einsteinMat = new THREE.MeshBasicMaterial({
      color: theme === 'light' ? '#3b6ea8' : '#8AB4E8',
      transparent: true,
      opacity: theme === 'light' ? 0.45 : 0.82,
    });
    const haloGeo = new THREE.TorusGeometry(1.42, 0.09, 16, 100);
    const haloMat = new THREE.MeshBasicMaterial({
      color: theme === 'light' ? '#586988' : '#9B8AEF',
      transparent: true,
      opacity: theme === 'light' ? 0.14 : 0.22,
    });
    disposables.push(coreGeo, coreMat, einsteinGeo, einsteinMat, haloGeo, haloMat);
    universe.add(new THREE.Mesh(coreGeo, coreMat));
    universe.add(new THREE.Mesh(einsteinGeo, einsteinMat));
    universe.add(new THREE.Mesh(haloGeo, haloMat));

    // 3. Swirling Accretion Disk & Cosmic Nebula Dust
    const diskCount = 1500;
    const diskPos = new Float32Array(diskCount * 3);
    const diskCol = new Float32Array(diskCount * 3);
    const cInner = new THREE.Color(theme === 'light' ? '#dbeafe' : '#F2F4F7');
    const cMid = new THREE.Color(theme === 'light' ? '#3b6ea8' : '#8AB4E8');
    const cOuter = new THREE.Color(theme === 'light' ? '#586988' : '#9B8AEF');
    const cRose = new THREE.Color(theme === 'light' ? '#8c7042' : '#E5C995');

    for (let i = 0; i < diskCount; i++) {
      const t = Math.pow(Math.random(), 1.35);
      const radius = 1.45 + t * 5.8;
      const angle = Math.random() * Math.PI * 2 + radius * 0.65;
      const spread = (Math.random() - 0.5) * (0.14 + t * 0.72);

      diskPos[i * 3] = Math.cos(angle) * radius;
      diskPos[i * 3 + 1] = spread;
      diskPos[i * 3 + 2] = Math.sin(angle) * radius;

      const c = new THREE.Color();
      if (t < 0.22) c.lerpColors(cInner, cMid, t / 0.22);
      else if (t < 0.68) c.lerpColors(cMid, cOuter, (t - 0.22) / 0.46);
      else c.lerpColors(cOuter, cRose, (t - 0.68) / 0.32);

      diskCol[i * 3] = c.r;
      diskCol[i * 3 + 1] = c.g;
      diskCol[i * 3 + 2] = c.b;
    }

    const diskGeo = new THREE.BufferGeometry();
    diskGeo.setAttribute('position', new THREE.BufferAttribute(diskPos, 3));
    diskGeo.setAttribute('color', new THREE.BufferAttribute(diskCol, 3));
    const diskMat = new THREE.PointsMaterial({
      size: 0.055,
      vertexColors: true,
      transparent: true,
      opacity: theme === 'light' ? 0.36 : 0.72,
      blending: theme === 'light' ? THREE.NormalBlending : THREE.AdditiveBlending,
      depthWrite: false,
    });
    disposables.push(diskGeo, diskMat);
    const diskPoints = new THREE.Points(diskGeo, diskMat);
    universe.add(diskPoints);

    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;
    let prev = 0;
    let ptrX = 0;
    let ptrY = 0;
    let scrollTarget = 0;
    let scrollSmooth = 0;

    const resize = () => {
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.setSize(w, h, false);
      renderer.render(scene, camera);
    };

    const animate = (now: number) => {
      const dt = prev ? Math.min(0.05, (now - prev) / 1000) : 0;
      prev = now;

      if (!motion.matches) {
        scrollSmooth += (scrollTarget - scrollSmooth) * Math.min(1, dt * 3.5);
        camera.position.z = 9.5 - scrollSmooth * 2.6;
        camera.position.y = 1.1 - scrollSmooth * 0.75;
        camera.lookAt(0, -scrollSmooth * 0.35, -2.5);

        diskPoints.rotation.y += dt * 0.09;
        universe.rotation.y += (0.1 + ptrX * 0.18 + scrollSmooth * 0.45 - universe.rotation.y) * Math.min(1, dt * 2.4);
        universe.rotation.x += (0.32 + ptrY * 0.14 - scrollSmooth * 0.18 - universe.rotation.x) * Math.min(1, dt * 2.4);
        scene.rotation.y += dt * 0.008;
      }

      renderer.render(scene, camera);
      if (!motion.matches) raf = requestAnimationFrame(animate);
    };

    const onMove = (e: PointerEvent) => {
      if (motion.matches || e.pointerType === 'touch') return;
      ptrX = e.clientX / window.innerWidth - 0.5;
      ptrY = e.clientY / window.innerHeight - 0.5;
    };

    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollTarget = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    };

    const resizeObs = new ResizeObserver(resize);
    resizeObs.observe(host);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    resize();
    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      resizeObs.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
      disposables.forEach(d => d.dispose());
      renderer.dispose();
      canvas.remove();
    };
  }, [theme]);

  return <div ref={hostRef} className="singularity-universe" aria-hidden="true" />;
}
