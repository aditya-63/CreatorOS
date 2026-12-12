import { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import { earthColorTexture, geographic, landGeometry, routeGeometry, spherical } from './globe-utils';
import type { GlobeMarker, GlobeProps } from './Globe.types';
import './Globe.css';

const output = '#include <colorspace_fragment>';
const clamp = T.MathUtils.clamp;

function createScene(host: HTMLDivElement) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setClearColor(0, 0);
  host.append(renderer.domElement);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(38, 1, 0.1, 40);
  const globe = new T.Group();
  globe.rotation.order = 'YXZ';
  globe.rotation.set(0.2, 0.44, 0);
  scene.add(globe);

  const sphere = new T.SphereGeometry(1, 96, 64);
  const core = new T.Mesh(sphere, new T.ShaderMaterial({
    transparent: true,
    uniforms: {
      opacity: { value: 1 },
      tint: { value: new T.Color('#586988') },
      earthMap: { value: null },
      hasMap: { value: 0 },
    },
    vertexShader: `
      varying vec3 facing;
      varying vec3 localPos;
      void main() {
        localPos = normalize(position);
        facing = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 facing;
      varying vec3 localPos;
      uniform float opacity;
      uniform vec3 tint;
      uniform sampler2D earthMap;
      uniform float hasMap;
      void main() {
        vec3 n = normalize(facing);
        float shade = 0.42 + 0.58 * max(0.0, dot(n, normalize(vec3(-0.65, 0.75, 0.72))));
        float rim = pow(1.0 - max(0.0, n.z), 2.7);
        vec3 base = vec3(0.012, 0.02, 0.045) + tint * 0.04;
        if (hasMap > 0.5) {
          float lng = atan(localPos.x, localPos.z);
          float lat = asin(clamp(localPos.y, -1.0, 1.0));
          vec2 uv = vec2(lng / 6.28318530718 + 0.5, 0.5 + lat / 3.14159265359);
          base = texture2D(earthMap, uv).rgb * shade;
        }
        vec3 horizon = mix(vec3(0.345, 0.412, 0.533), vec3(0.541, 0.706, 0.910), rim);
        vec3 finalCol = base + horizon * rim * 0.72;
        gl_FragColor = vec4(finalCol, opacity);
        ${output}
      }`,
  }));
  core.renderOrder = -1;
  globe.add(core);

  const dots = new T.Points(new T.BufferGeometry(), new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      tint: { value: new T.Color() }, size: { value: 1 }, opacity: { value: 1 },
      softness: { value: 0.14 },
    },
    vertexShader: `
      uniform float size;
      varying float light;
      void main() {
        vec4 eye = modelViewMatrix * vec4(position, 1.0);
        vec3 n = normalize(normalMatrix * position);
        float face = max(0.0, dot(n, normalize(-eye.xyz)));
        light = (0.36 + 0.64 * pow(face, 0.48))
          * (0.62 + 0.38 * max(0.0, dot(n, normalize(vec3(-0.6, 0.8, 0.7)))));
        gl_PointSize = max(1.0, size / -eye.z);
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      uniform vec3 tint;
      uniform float opacity;
      uniform float softness;
      varying float light;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float coverage = 1.0 - smoothstep(0.5 - max(softness, fwidth(d)), 0.5, d);
        gl_FragColor = vec4(tint, coverage * opacity * light);
        ${output}
      }`,
  }));
  globe.add(dots);

  const atmosphere = new T.Mesh(sphere, new T.ShaderMaterial({
    side: T.BackSide,
    transparent: true,
    depthWrite: false,
    uniforms: { tint: { value: new T.Color() } },
    vertexShader: `
      varying vec3 n;
      varying vec3 eye;
      void main() {
        n = normalize(normalMatrix * normal);
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        eye = -view.xyz;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      uniform vec3 tint;
      varying vec3 n;
      varying vec3 eye;
      void main() {
        float rim = abs(dot(normalize(n), normalize(eye)));
        gl_FragColor = vec4(tint, smoothstep(0.0, 0.24, rim) * pow(1.0 - rim, 3.0) * 0.25);
        ${output}
      }`,
  }));
  atmosphere.renderOrder = -2;
  globe.add(atmosphere);

  return { renderer, scene, camera, globe, sphere, core, dots, atmosphere };
}

function createRoute(group: T.Group, time: number, interval: number, index: number) {
  const geometry = routeGeometry(96);
  const tint = { value: new T.Color() };
  const head = { value: 0 };
  const fade = { value: 0 };
  const line = new T.Line(geometry, new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { tint, head, fade },
    vertexShader: `
      attribute float progress;
      varying float t;
      void main() {
        t = progress;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 tint;
      uniform float head;
      uniform float fade;
      varying float t;
      void main() {
        float dash = smoothstep(head - 0.25, head, t) * (1.0 - smoothstep(head, head + 0.025, t));
        gl_FragColor = vec4(mix(tint, vec3(1.0, 0.91, 0.99), dash * 0.72), (0.28 + dash * 0.72) * fade);
        ${output}
      }`,
  }));
  const positions = geometry.getAttribute('position');
  const endpoints = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(
    [0, positions.count - 1].flatMap(i => [positions.getX(i), positions.getY(i), positions.getZ(i)]), 3,
  ));
  const markers = new T.Points(endpoints, new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { tint, fade, pixelRatio: { value: 1 } },
    vertexShader: `
      uniform float pixelRatio;
      void main() {
        vec4 eye = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = 41.0 * pixelRatio / -eye.z;
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      uniform vec3 tint;
      uniform float fade;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float center = 1.0 - smoothstep(0.08, 0.18, d);
        float glow = (1.0 - smoothstep(0.0, 0.5, d)) * 0.58;
        gl_FragColor = vec4(mix(tint, vec3(1.0), center * 0.75), max(center, glow) * fade);
        ${output}
      }`,
  }));
  line.renderOrder = 1;
  markers.renderOrder = 2;
  group.add(line, markers);
  return {
    tint, head, fade, markers,
    born: time,
    replaceAt: time + interval * T.MathUtils.randFloat(0.7, 1.3),
    phase: index * 0.371,
    dispose() {
      group.remove(line, markers);
      geometry.dispose();
      endpoints.dispose();
      line.material.dispose();
      markers.material.dispose();
    },
  };
}

export function Globe(props: GlobeProps) {
  const host = useRef<HTMLDivElement>(null);
  const options = useRef(props);
  const runtime = useRef<ReturnType<typeof createScene> | null>(null);
  const ready = useRef(false);
  const [error, setError] = useState<string>();
  useEffect(() => { options.current = props; }, [props]);

  useEffect(() => {
    const element = host.current!;
    let view: ReturnType<typeof createScene>;
    try {
      view = createScene(element);
    } catch {
      setError('This globe requires WebGL 2.');
      return;
    }
    runtime.current = view;
    ready.current = false;
    const { renderer, scene, camera, globe, sphere, core, dots, atmosphere } = view;
    const canvas = renderer.domElement;
    canvas.setAttribute('aria-label', 'Interactive dotted Earth with animated routes');
    canvas.setAttribute('role', 'img');
    const routes: ReturnType<typeof createRoute>[] = [];
    const markerGroup = new T.Group();
    globe.add(markerGroup);
    const markerItems: { marker: GlobeMarker; hitMesh: T.Mesh; coreMesh: T.Mesh; haloMesh: T.Mesh; phase: number }[] = [];
    let markerSignature = '';
    const raycaster = new T.Raycaster();
    const hit = new T.Vector3();
    const bounds = new T.Sphere(new T.Vector3(), 1);
    const velocity = new T.Vector2();
    const direction = new T.Vector2();
    let active: { id: number; x: number; y: number; startX: number; startY: number; time: number; moved: boolean } | undefined;
    let distanceScale = 1;
    let aspect = 1;
    let height = 1;
    let lastTime = performance.now();
    let elapsed = 0;
    let zoomInteractionUntil = 0;
    let frame = 0;
    let previousColors: [string?, string?, string?] = [];
    let sizeDirty = true;
    const observer = new ResizeObserver(() => { sizeDirty = true; });
    observer.observe(element);

    function down(event: PointerEvent) {
      if (options.current.interactive === false || active || event.button !== 0) return;
      active = { id: event.pointerId, x: event.clientX, y: event.clientY, startX: event.clientX,
        startY: event.clientY, time: event.timeStamp, moved: false };
      velocity.set(0, 0);
      canvas.setPointerCapture(event.pointerId);
    }
    function move(event: PointerEvent) {
      if (!active || active.id !== event.pointerId || options.current.interactive === false) return;
      if (!active.moved && Math.hypot(event.clientX - active.startX, event.clientY - active.startY) < 4) return;
      active.moved = true;
      const sensitivity = 3.4 / Math.max(160, height);
      const dx = (event.clientX - active.x) * sensitivity;
      const dy = (event.clientY - active.y) * sensitivity;
      const dt = Math.max(0.008, (event.timeStamp - active.time) / 1000);
      globe.rotation.y += dx;
      globe.rotation.x = clamp(globe.rotation.x + dy, -1.46, 1.46);
      velocity.set(clamp(dx / dt, -7, 7), clamp(dy / dt, -7, 7));
      Object.assign(active, { x: event.clientX, y: event.clientY, time: event.timeStamp });
    }
    function end(event: PointerEvent) {
      if (!active || active.id !== event.pointerId) return;
      const click = !active.moved && event.type === 'pointerup';
      if (event.timeStamp - active.time > 85 || event.type !== 'pointerup') velocity.set(0, 0);
      active = undefined;
      const { interactive, onGlobeClick, onMarkerClick } = options.current;
      if (!click || interactive === false) return;
      const rect = canvas.getBoundingClientRect();
      direction.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
      camera.updateMatrixWorld();
      globe.updateMatrixWorld();
      raycaster.setFromCamera(direction, camera);
      if (onMarkerClick && markerItems.length > 0) {
        const markerHits = raycaster.intersectObjects(markerItems.map(item => item.hitMesh), false);
        if (markerHits.length > 0) {
          const hitItem = markerItems.find(item => item.hitMesh === markerHits[0].object);
          if (hitItem) {
            onMarkerClick(hitItem.marker);
            return;
          }
        }
      }
      if (onGlobeClick && raycaster.ray.intersectSphere(bounds, hit)) {
        onGlobeClick(geographic(globe.worldToLocal(hit)), event);
      }
    }
    function wheel(event: WheelEvent) {
      if (options.current.interactive === false || !options.current.enableZoom) return;
      event.preventDefault();
      zoomInteractionUntil = performance.now() + 160;
      const pixels = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1);
      distanceScale = clamp(distanceScale * Math.exp(pixels * 0.001), 0.64, 2.2);
    }
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('lostpointercapture', end);
    canvas.addEventListener('wheel', wheel, { passive: false });

    const arcColor = new T.Color();
    let zoom = 1;
    function animate(time: number) {
      frame = requestAnimationFrame(animate);
      const delta = clamp((time - lastTime) / 1000, 0, 0.05);
      lastTime = time;
      elapsed += delta * 1000;
      const {
        primaryColor = '#3b82f6', neutralColor = '#9ca3af', atmosphereColor = neutralColor,
        showAtmosphere = true, atmosphereAltitude = 0.3, autoRotateSpeed = 0.85, interactive = true,
        arcCount = 10, arcInterval = 6000, arcAnimationDuration = 2000, cameraAltitude = 2,
        pointSize = 0.25, pointResolution = 5, globeOpacity = 1, enableZoom = false,
      } = options.current;

      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      if (sizeDirty || pixelRatio !== renderer.getPixelRatio()) {
        const width = Math.max(1, element.clientWidth);
        height = Math.max(1, element.clientHeight);
        aspect = width / height;
        camera.aspect = aspect;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(pixelRatio);
        renderer.setSize(width, height, false);
        sizeDirty = false;
      }
      if (!interactive) {
        if (active && canvas.hasPointerCapture(active.id)) canvas.releasePointerCapture(active.id);
        active = undefined;
        velocity.set(0, 0);
      }
      if (!active) {
        const { focusTarget } = options.current;
        if (focusTarget) {
          const targetY = -T.MathUtils.degToRad(focusTarget.lng);
          const targetX = T.MathUtils.clamp(T.MathUtils.degToRad(focusTarget.lat), -1.46, 1.46);
          const diffY = Math.atan2(Math.sin(targetY - globe.rotation.y), Math.cos(targetY - globe.rotation.y));
          globe.rotation.y += diffY * Math.min(1, delta * 4.5);
          globe.rotation.x += (targetX - globe.rotation.x) * Math.min(1, delta * 4.5);
          velocity.set(0, 0);
        } else {
          const rotation = time >= zoomInteractionUntil ? autoRotateSpeed * 0.105 : 0;
          globe.rotation.y += (rotation + velocity.x) * delta;
          globe.rotation.x = clamp(globe.rotation.x + velocity.y * delta, -1.46, 1.46);
          velocity.multiplyScalar(Math.exp(-5.2 * delta));
        }
      }
      const targetDistance = options.current.focusTarget ? 0.62 : (!enableZoom || !interactive ? 1 : distanceScale);
      zoom = T.MathUtils.lerp(zoom, targetDistance, 1 - Math.exp(-5.5 * delta));
      camera.position.z = Math.max(2.15, (2.08 + Math.max(0, cameraAltitude)) * zoom) / Math.min(aspect, 1);

      const { markers = [], selectedMarkerId } = options.current;
      const nextSig = markers.map(m => `${m.id}:${m.lat}:${m.lng}:${m.color ?? ''}`).join('|');
      if (nextSig !== markerSignature) {
        markerSignature = nextSig;
        while (markerItems.length) {
          const prevItem = markerItems.pop()!;
          markerGroup.remove(prevItem.hitMesh, prevItem.coreMesh, prevItem.haloMesh);
          prevItem.hitMesh.geometry.dispose();
          (prevItem.hitMesh.material as T.Material).dispose();
          prevItem.coreMesh.geometry.dispose();
          (prevItem.coreMesh.material as T.Material).dispose();
          prevItem.haloMesh.geometry.dispose();
          (prevItem.haloMesh.material as T.Material).dispose();
        }
        markers.forEach((marker, idx) => {
          const pos = spherical(marker.lat, marker.lng).multiplyScalar(1.018);
          const normal = pos.clone().normalize();
          const col = new T.Color(marker.color || '#5cc8ff');

          const coreMesh = new T.Mesh(
            new T.SphereGeometry(0.028, 16, 16),
            new T.MeshBasicMaterial({ color: col }),
          );
          coreMesh.position.copy(pos);

          const haloMesh = new T.Mesh(
            new T.RingGeometry(0.036, 0.062, 24),
            new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.72, side: T.DoubleSide, depthWrite: false }),
          );
          haloMesh.position.copy(pos);
          haloMesh.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), normal);

          const hitMesh = new T.Mesh(
            new T.SphereGeometry(0.085, 10, 10),
            new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
          );
          hitMesh.position.copy(pos);

          markerGroup.add(coreMesh, haloMesh, hitMesh);
          markerItems.push({ marker, hitMesh, coreMesh, haloMesh, phase: idx * 0.9 });
        });
      }
      markerItems.forEach(item => {
        const isSelected = item.marker.id === selectedMarkerId;
        const pulse = 1 + 0.35 * Math.sin(elapsed * 0.004 + item.phase);
        item.coreMesh.scale.setScalar(isSelected ? 1.45 : 1);
        item.haloMesh.scale.setScalar(isSelected ? pulse * 1.45 : pulse);
        (item.haloMesh.material as T.MeshBasicMaterial).opacity = isSelected ? 0.95 : 0.6;
      });

      if (primaryColor !== previousColors[0] || neutralColor !== previousColors[1] || atmosphereColor !== previousColors[2]) {
        arcColor.setStyle(primaryColor);
        dots.material.uniforms.tint.value.setStyle(neutralColor);
        core.material.uniforms.tint.value.copy(dots.material.uniforms.tint.value);
        atmosphere.material.uniforms.tint.value.setStyle(atmosphereColor);
        previousColors = [primaryColor, neutralColor, atmosphereColor];
      }
      atmosphere.visible = showAtmosphere && atmosphereAltitude > 0;
      atmosphere.scale.setScalar(1 + clamp(atmosphereAltitude, 0, 1) * 0.24);
      const opacity = clamp(globeOpacity, 0, 1);
      core.material.uniforms.opacity.value = opacity;
      dots.material.uniforms.opacity.value = opacity;
      dots.material.uniforms.size.value = Math.max(0, pointSize) * height * pixelRatio * 0.058;
      dots.material.uniforms.softness.value = 0.62 / clamp(pointResolution, 1, 32);
      dots.visible = pointSize > 0;

      const count = Math.round(clamp(arcCount, 0, 64));
      const travel = Math.max(1, arcAnimationDuration);
      const interval = Math.max(arcInterval, travel * 1.5);
      while (routes.length > count) routes.pop()!.dispose();
      while (routes.length < count) routes.push(createRoute(globe, elapsed, interval, routes.length));
      routes.forEach((current, index) => {
        let route = current;
        if (elapsed >= route.replaceAt) {
          route.dispose();
          route = routes[index] = createRoute(globe, elapsed, interval, index);
        }
        const age = elapsed - route.born;
        route.tint.value.copy(arcColor);
        route.head.value = ((age / travel + route.phase) % 1.35) - 0.1;
        route.fade.value = Math.min(1, age / 380, (route.replaceAt - elapsed) / 440) * opacity;
        route.markers.material.uniforms.pixelRatio.value = pixelRatio;
      });
      renderer.render(scene, camera);
      if (!ready.current && dots.geometry.hasAttribute('position')) {
        ready.current = true;
        options.current.onReady?.();
      }
    }
    frame = requestAnimationFrame(animate);

    return () => {
      runtime.current = null;
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', end);
      canvas.removeEventListener('pointercancel', end);
      canvas.removeEventListener('lostpointercapture', end);
      canvas.removeEventListener('wheel', wheel);
      routes.forEach(route => route.dispose());
      markerItems.forEach(item => {
        item.hitMesh.geometry.dispose();
        (item.hitMesh.material as T.Material).dispose();
        item.coreMesh.geometry.dispose();
        (item.coreMesh.material as T.Material).dispose();
        item.haloMesh.geometry.dispose();
        (item.haloMesh.material as T.Material).dispose();
      });
      sphere.dispose();
      core.material.dispose();
      dots.geometry.dispose();
      dots.material.dispose();
      atmosphere.material.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  const { width, height, className, interactive = true, landDotRows = 200, landMapUrl } = props;
  useEffect(() => {
    const view = runtime.current;
    if (!view) return;
    let cancelled = false;
    setError(undefined);
    earthColorTexture().then(texture => {
      if (cancelled) return;
      view.core.material.uniforms.earthMap.value = texture;
      view.core.material.uniforms.hasMap.value = 1;
    }).catch(() => {});
    landGeometry(landDotRows, landMapUrl).then(geometry => {
      if (cancelled) {
        geometry.dispose();
        return;
      }
      view.dots.geometry.dispose();
      view.dots.geometry = geometry;
    }).catch(() => {
      if (!cancelled) setError('The land map could not be loaded.');
    });
    return () => { cancelled = true; };
  }, [landDotRows, landMapUrl]);

  return (
    <div
      ref={host}
      className={['globe', className].filter(Boolean).join(' ')}
      data-interactive={interactive || undefined}
      style={{ width: width === 'auto' ? undefined : width, height: height === 'auto' ? undefined : height }}
    >
      {error && <span className="globe__message" role="status">{error}</span>}
    </div>
  );
}
