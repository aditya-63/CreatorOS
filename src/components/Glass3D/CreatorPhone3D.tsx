import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface PhonePose {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  scale: number;
  label: string;
  metric: string;
  sub: string;
  bars: number[];
}

function getPoseForPath(path: string): PhonePose {
  if (path.startsWith('/content/discovery') || path.startsWith('/content/trends')) {
    return {
      x: 2.35, y: 0.78, z: -0.3,
      rx: 0.16, ry: -0.58, rz: 0.14,
      scale: 0.84,
      label: 'TREND RADAR',
      metric: '248 SIGNALS',
      sub: '12 Global Markets · Live',
      bars: [0.42, 0.78, 0.56, 0.94, 0.71, 0.88],
    };
  }
  if (path.startsWith('/content/recommendations')) {
    return {
      x: -2.35, y: -0.45, z: 0.1,
      rx: -0.1, ry: 0.48, rz: -0.12,
      scale: 0.86,
      label: 'DAILY TOP 10',
      metric: '9.4 SCORE',
      sub: 'Script Briefs Ready',
      bars: [0.88, 0.92, 0.76, 0.65, 0.81, 0.95],
    };
  }
  if (path.startsWith('/performance')) {
    return {
      x: 2.45, y: -0.52, z: -0.15,
      rx: -0.14, ry: -0.42, rz: -0.16,
      scale: 0.85,
      label: 'PERFORMANCE',
      metric: '1.8M VIEWS',
      sub: '+34% Watch Retention',
      bars: [0.35, 0.48, 0.62, 0.75, 0.89, 0.98],
    };
  }
  if (path.startsWith('/business')) {
    return {
      x: -2.38, y: 0.65, z: -0.2,
      rx: 0.12, ry: 0.55, rz: 0.12,
      scale: 0.84,
      label: 'BRAND DEALS',
      metric: 'ACTIVE PIPELINE',
      sub: 'Invoices & Milestones',
      bars: [0.64, 0.82, 0.54, 0.91, 0.78, 0.86],
    };
  }
  if (path.startsWith('/settings') || path.startsWith('/agents')) {
    return {
      x: 2.38, y: 0.1, z: -0.25,
      rx: 0.08, ry: -2.78, rz: 0.08,
      scale: 0.82,
      label: 'CREATOR OS',
      metric: 'NEURAL CORE',
      sub: 'Local Engine Synced',
      bars: [0.7, 0.7, 0.85, 0.85, 0.92, 0.92],
    };
  }
  // Default /dashboard
  return {
    x: 2.42, y: -0.18, z: 0.0,
    rx: 0.08, ry: -0.46, rz: -0.08,
    scale: 0.92,
    label: 'CREATOR STUDIO',
    metric: 'ON AIR · 96%',
    sub: 'Reels · Shorts · Longform',
    bars: [0.52, 0.74, 0.68, 0.95, 0.83, 0.91],
  };
}

function drawPhoneScreen(ctx: CanvasRenderingContext2D, pose: PhonePose) {
  const w = 512;
  const h = 1024;

  // Deep space OLED background
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0c0a16');
  bg.addColorStop(0.55, '#07060d');
  bg.addColorStop(1, '#140f1e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle Ice Blue & Cosmic Purple glow
  const glow = ctx.createRadialGradient(256, 310, 20, 256, 310, 280);
  glow.addColorStop(0, 'rgba(138, 180, 232, 0.32)');
  glow.addColorStop(0.55, 'rgba(155, 138, 239, 0.16)');
  glow.addColorStop(1, 'rgba(3, 5, 8, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Dynamic Island pill
  ctx.fillStyle = '#030508';
  ctx.beginPath();
  ctx.roundRect(178, 32, 156, 36, 18);
  ctx.fill();

  // Top tag
  ctx.fillStyle = '#8AB4E8';
  ctx.font = '700 22px monospace';
  ctx.fillText(pose.label, 44, 132);

  // Main metric
  ctx.fillStyle = '#F2F4F7';
  ctx.font = '700 48px system-ui, sans-serif';
  ctx.fillText(pose.metric, 44, 196);

  ctx.fillStyle = '#929BAA';
  ctx.font = '500 24px system-ui, sans-serif';
  ctx.fillText(pose.sub, 44, 236);

  // Creator Reel / Video Frame Card
  ctx.strokeStyle = 'rgba(138, 180, 232, 0.45)';
  ctx.lineWidth = 2;
  ctx.fillStyle = 'rgba(35, 43, 56, 0.42)';
  ctx.beginPath();
  ctx.roundRect(42, 284, 428, 340, 28);
  ctx.fill();
  ctx.stroke();

  // Play triangle inside reel frame
  ctx.fillStyle = '#E5C995';
  ctx.beginPath();
  ctx.moveTo(232, 412);
  ctx.lineTo(298, 452);
  ctx.lineTo(232, 492);
  ctx.closePath();
  ctx.fill();

  // Creator waveform / engagement bars
  const barW = 48;
  const gap = 22;
  const startX = 56;
  const baseY = 860;
  pose.bars.forEach((val, idx) => {
    const bh = Math.round(val * 170);
    const x = startX + idx * (barW + gap);
    const barGrad = ctx.createLinearGradient(0, baseY - bh, 0, baseY);
    barGrad.addColorStop(0, '#f5cc7f');
    barGrad.addColorStop(1, '#8c6bb1');
    ctx.fillStyle = barGrad;
    ctx.beginPath();
    ctx.roundRect(x, baseY - bh, barW, bh, 12);
    ctx.fill();
  });

  // Bottom home bar
  ctx.fillStyle = 'rgba(248, 245, 238, 0.55)';
  ctx.beginPath();
  ctx.roundRect(176, 976, 160, 8, 4);
  ctx.fill();
}

/**
 * Persistent Three.js 3D Smartphone + orbiting Content Creator elements
 * that continuously glide and reorient across tabs.
 */
export function CreatorPhone3D({ path }: { path: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const poseRef = useRef<PhonePose>(getPoseForPath(path));
  const screenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const screenTexRef = useRef<THREE.CanvasTexture | null>(null);

  useEffect(() => {
    const nextPose = getPoseForPath(path);
    poseRef.current = nextPose;
    if (screenCanvasRef.current && screenTexRef.current) {
      const ctx = screenCanvasRef.current.getContext('2d');
      if (ctx) {
        drawPhoneScreen(ctx, nextPose);
        screenTexRef.current.needsUpdate = true;
      }
    }
  }, [path]);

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
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50);
    camera.position.set(0, 0, 7.6);

    const ambient = new THREE.AmbientLight(0xF2F4F7, 0.75);
    const goldKey = new THREE.DirectionalLight(0x8AB4E8, 2.4);
    goldKey.position.set(4, 5, 5);
    const violetRim = new THREE.DirectionalLight(0x9B8AEF, 2.0);
    violetRim.position.set(-4, -3, 3);
    const frontFill = new THREE.PointLight(0xffffff, 1.1, 16);
    frontFill.position.set(0, 1.5, 4);
    scene.add(ambient, goldKey, violetRim, frontFill);

    const rig = new THREE.Group();
    scene.add(rig);

    const disposables: { dispose: () => void }[] = [];

    // 1. 3D Smartphone Body
    const bodyGeo = new THREE.BoxGeometry(1.06, 2.12, 0.11);
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#16141f'),
      metalness: 0.82,
      roughness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
    });
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    rig.add(bodyMesh);

    // Metallic Ice Blue Frame Rim
    const rimGeo = new THREE.BoxGeometry(1.09, 2.15, 0.08);
    const rimMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#8AB4E8'),
      metalness: 0.9,
      roughness: 0.25,
    });
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rig.add(rimMesh);

    // Dynamic OLED Screen Texture
    const screenCanvas = document.createElement('canvas');
    screenCanvas.width = 512;
    screenCanvas.height = 1024;
    screenCanvasRef.current = screenCanvas;
    const sCtx = screenCanvas.getContext('2d');
    if (sCtx) drawPhoneScreen(sCtx, poseRef.current);

    const screenTex = new THREE.CanvasTexture(screenCanvas);
    screenTex.colorSpace = THREE.SRGBColorSpace;
    screenTexRef.current = screenTex;

    const screenGeo = new THREE.PlaneGeometry(0.96, 2.0);
    const screenMat = new THREE.MeshBasicMaterial({ map: screenTex });
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.z = 0.058;
    rig.add(screenMesh);

    // Back Camera Module (visible when phone rotates on Settings / Agents or transitions)
    const camBumpGeo = new THREE.BoxGeometry(0.42, 0.44, 0.04);
    const camBumpMat = new THREE.MeshStandardMaterial({ color: '#0d0c14', metalness: 0.7, roughness: 0.2 });
    const camBump = new THREE.Mesh(camBumpGeo, camBumpMat);
    camBump.position.set(-0.24, 0.72, -0.068);
    rig.add(camBump);

    const lensGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.03, 24);
    const lensMat = new THREE.MeshStandardMaterial({ color: '#8AB4E8', metalness: 0.95, roughness: 0.15 });
    [
      [-0.33, 0.81],
      [-0.33, 0.63],
      [-0.15, 0.72],
    ].forEach(([lx, ly]) => {
      const lens = new THREE.Mesh(lensGeo, lensMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(lx, ly, -0.09);
      rig.add(lens);
    });

    // 2. Orbiting Content Creator 3D Elements around the phone
    const orbitGroup = new THREE.Group();
    rig.add(orbitGroup);

    // Creator Ring-Light Halo
    const ringLightGeo = new THREE.TorusGeometry(0.96, 0.018, 16, 80);
    const ringLightMat = new THREE.MeshBasicMaterial({
      color: '#E5C995',
      transparent: true,
      opacity: 0.55,
    });
    const ringLight = new THREE.Mesh(ringLightGeo, ringLightMat);
    ringLight.rotation.set(Math.PI / 2.4, 0.35, 0);
    orbitGroup.add(ringLight);

    // 3D Play / Reel Prism
    const playShape = new THREE.Shape();
    playShape.moveTo(-0.12, -0.14);
    playShape.lineTo(0.16, 0);
    playShape.lineTo(-0.12, 0.14);
    playShape.closePath();
    const playGeo = new THREE.ExtrudeGeometry(playShape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 });
    const playMat = new THREE.MeshPhysicalMaterial({
      color: '#8AB4E8',
      metalness: 0.5,
      roughness: 0.18,
      clearcoat: 1.0,
    });
    const playPrism = new THREE.Mesh(playGeo, playMat);
    playPrism.position.set(-0.92, 0.62, 0.28);
    orbitGroup.add(playPrism);

    // 3D Viral Analytics Diamond
    const diamondGeo = new THREE.OctahedronGeometry(0.16, 0);
    const diamondMat = new THREE.MeshPhysicalMaterial({
      color: '#9B8AEF',
      metalness: 0.4,
      roughness: 0.12,
      transmission: 0.45,
      transparent: true,
      opacity: 0.9,
    });
    const diamond = new THREE.Mesh(diamondGeo, diamondMat);
    diamond.position.set(0.9, -0.58, 0.24);
    orbitGroup.add(diamond);

    // 3D Creator Coin / Token Disc
    const coinGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.035, 28);
    const coinMat = new THREE.MeshStandardMaterial({ color: '#f5cc7f', metalness: 0.88, roughness: 0.2 });
    const coin = new THREE.Mesh(coinGeo, coinMat);
    coin.position.set(0.84, 0.72, -0.2);
    coin.rotation.x = Math.PI / 3;
    orbitGroup.add(coin);

    disposables.push(
      bodyGeo, bodyMat, rimGeo, rimMat, screenGeo, screenMat, screenTex,
      camBumpGeo, camBumpMat, lensGeo, lensMat,
      ringLightGeo, ringLightMat, playGeo, playMat,
      diamondGeo, diamondMat, coinGeo, coinMat
    );

    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;
    let prev = 0;
    let elapsed = 0;

    // Initialize at target pose
    rig.position.set(poseRef.current.x, poseRef.current.y, poseRef.current.z);
    rig.rotation.set(poseRef.current.rx, poseRef.current.ry, poseRef.current.rz);
    rig.scale.setScalar(poseRef.current.scale);

    const resize = () => {
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      renderer.render(scene, camera);
    };

    const animate = (now: number) => {
      const dt = prev ? Math.min(0.05, (now - prev) / 1000) : 0;
      prev = now;
      elapsed += dt;

      const target = poseRef.current;
      const isCompact = host.clientWidth < 960;
      const mobileScale = isCompact ? 0.56 : 1;
      const tx = isCompact ? (target.x > 0 ? 1.05 : -1.05) : target.x;
      const ty = isCompact ? 1.25 : target.y;

      const ease = motion.matches ? 1 : Math.min(1, dt * 3.4);
      const floatY = motion.matches ? 0 : Math.sin(elapsed * 1.45) * 0.11;
      const floatRotY = motion.matches ? 0 : Math.sin(elapsed * 0.85) * 0.12;

      rig.position.x += (tx - rig.position.x) * ease;
      rig.position.y += (ty + floatY - rig.position.y) * ease;
      rig.position.z += (target.z - rig.position.z) * ease;

      rig.rotation.x += (target.rx - rig.rotation.x) * ease;
      rig.rotation.y += (target.ry + floatRotY - rig.rotation.y) * ease;
      rig.rotation.z += (target.rz - rig.rotation.z) * ease;

      const nextScale = rig.scale.x + (target.scale * mobileScale - rig.scale.x) * ease;
      rig.scale.setScalar(nextScale);

      if (!motion.matches) {
        orbitGroup.rotation.y = elapsed * 0.48;
        playPrism.rotation.y = elapsed * 1.1;
        playPrism.position.y = 0.62 + Math.sin(elapsed * 2.1) * 0.08;
        diamond.rotation.y = -elapsed * 1.2;
        diamond.rotation.x = elapsed * 0.7;
        coin.rotation.z = elapsed * 1.4;
      }

      renderer.render(scene, camera);
      if (!motion.matches) raf = requestAnimationFrame(animate);
    };

    const resizeObs = new ResizeObserver(resize);
    resizeObs.observe(host);
    resize();
    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      resizeObs.disconnect();
      disposables.forEach(d => d.dispose());
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  return <div ref={hostRef} className="creator-phone-stage" aria-hidden="true" />;
}
