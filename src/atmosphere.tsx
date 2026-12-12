import { useEffect, useRef, type CSSProperties } from 'react';
import { markets } from './data';

export function AuroraBlur() {
  return <div className="aurora-blur" data-effect="aurora-blur" aria-hidden="true"><i /><i /><i /><i /></div>;
}

const cloudVertex = `attribute vec2 a; void main(){gl_Position=vec4(a,0.,1.);}`;
const cloudFragment = `
precision mediump float;
uniform vec2 size;
uniform vec2 wind;
uniform float time;
float hash(vec2 p){return fract(sin(dot(p,vec2(27.19,71.71)))*4375.89);}
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float fbm(vec2 p){
  float n=0., w=.53;
  for(int i=0;i<5;i++){n+=w*noise(p);p=mat2(1.57,1.13,-1.13,1.57)*p;w*=.5;}
  return n;
}
float density(vec2 p){
  vec2 q=vec2(p.x*5.3+time*.033,p.y*4.7)+wind;
  q+=.42*vec2(fbm(q+time*.038),fbm(q-vec2(time*.042,6.)));
  float skyline=.34+.085*sin(p.x*14.1+time*.12)+.09*sin(p.x*25.4-time*.12);
  return fbm(q)-.43-clamp((p.y-skyline)*1.34,-.19,.62);
}
void main(){
  vec2 p=gl_FragCoord.xy/size;
  float bank=0., shade=0.;
  for(int i=0;i<5;i++){
    float z=float(i);
    vec2 layer=(p-.5)*(1.+z*.09)+.5+vec2(z*.066,z*.039);
    float d=density(layer);
    float alpha=smoothstep(-.045,.25,d)*.38;
    float light=clamp(.43+(d-density(layer+vec2(-.027,.046)))*4.,0.,1.);
    shade+=light*alpha*(1.-bank);bank+=alpha*(1.-bank);
  }
  float edge=smoothstep(.05,.47,p.y)*(1.-smoothstep(.47,.69,p.y));
  vec3 hue=mix(vec3(.10,.24,.31),vec3(.63,.88,.93),shade/max(bank,.005));
  gl_FragColor=vec4(hue,bank*edge*.79);
}
`;

export function CloudAtlas() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const host = canvas.parentElement!;
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false });
    if (!gl) return;
    const program = gl.createProgram()!;
    const shaders = [[gl.VERTEX_SHADER, cloudVertex], [gl.FRAGMENT_SHADER, cloudFragment]] as const;
    for (const [type, source] of shaders) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'a');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const time = gl.getUniformLocation(program, 'time');
    const size = gl.getUniformLocation(program, 'size');
    const wind = gl.getUniformLocation(program, 'wind');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0, visible = true, windX = 0, windY = 0, targetX = 0, targetY = 0, previous = -1;
    function draw(now: number) {
      if (!visible) return;
      if (reduced.matches || now - previous >= 38) {
        previous = now;
        windX += (targetX - windX) * .08;
        windY += (targetY - windY) * .08;
        gl!.uniform1f(time, reduced.matches ? 0 : now / 1000);
        gl!.uniform2f(wind, windX, windY);
        gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
      }
      if (!reduced.matches) frame = requestAnimationFrame(draw);
    }
    function restart() { cancelAnimationFrame(frame); previous = -100; draw(performance.now()); }
    const resize = new ResizeObserver(() => {
      canvas.width = Math.max(1, Math.min(420, Math.round(canvas.clientWidth * .43)));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * .43));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, canvas.width, canvas.height);
      restart();
    });
    const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; restart(); });
    const move = (event: PointerEvent) => {
      if (reduced.matches || event.pointerType === 'touch') return;
      const bounds = host.getBoundingClientRect();
      targetX = (.5 - (event.clientX - bounds.left) / bounds.width) * 1.5;
      targetY = ((event.clientY - bounds.top) / bounds.height - .5) * .52;
    };
    const rest = () => { targetX = 0; targetY = 0; };
    resize.observe(canvas); visibility.observe(canvas);
    host.addEventListener('pointermove', move);
    host.addEventListener('pointerleave', rest);
    reduced.addEventListener('change', restart);
    return () => {
      resize.disconnect(); visibility.disconnect(); cancelAnimationFrame(frame);
      host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', rest);
      reduced.removeEventListener('change', restart);
      gl.deleteBuffer(buffer); gl.deleteProgram(program);
    };
  }, []);
  return <canvas className="cloud-atlas" data-effect="cloud-atlas" ref={ref} aria-hidden="true" />;
}

const signals = [[17,29],[84,24],[74,76],[43,60],[92,52],[26,84]];
export function CircuitFlash() {
  const ref = useRef<SVGSVGElement>(null);
  const focus = useRef<SVGGElement>(null);
  const label = useRef<SVGTextElement>(null);
  function track(event: React.PointerEvent<SVGSVGElement>) {
    if (event.pointerType === 'touch' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.max(10, Math.min(90, (event.clientX - rect.left) / rect.width * 100));
    const y = Math.max(14, Math.min(86, (event.clientY - rect.top) / rect.height * 100));
    focus.current?.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
    if (label.current) label.current.textContent = x.toFixed(0) + ' / ' + y.toFixed(0);
  }
  return <svg className="circuit-flash" data-effect="circuit-flash" ref={ref} aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" onPointerMove={track}>
    {Array.from({length: 216}, (_, i) => <rect key={i} x={4 + (i % 18) * 5.4} y={4 + Math.floor(i / 18) * 8.2} width="1.65" height=".78" opacity={.08 + ((i * 61) % 83) / 122} />)}
    {signals.map(([x,y], i) => <g key={x} className="circuit-signal" style={{ animationDelay: -i * .66 + 's' }}>
      <path d={`M${i % 2 ? 100 : 0} ${y - 9} H${x + (i % 2 ? 7 : -7)} L${x} ${y}`} />
      <rect x={x - 3} y={y - 4} width="6" height="8" rx=".5" />
      <circle cx={x} cy={y} r=".82" />
    </g>)}
    <g className="circuit-target" ref={focus} transform="translate(71 52)"><path d="M-9 -3 V-8 H-6 M6 -8 H9 V-3 M9 3 V8 H6 M-6 8 H-9 V3 M-3 0 H3 M0 -4 V4" /><text x="-9" y="14" ref={label}>71 / 52</text></g>
  </svg>;
}

export function Circles({ countries, selected, onSelect }: { countries: string[]; selected: string; onSelect: (country: string) => void }) {
  const rings = countries.length > 5 ? [countries.slice(0, 4), countries.slice(4)] : [countries];
  return <div className="market-circles" data-effect="circles" aria-label="Orbiting market selector">
    <div className="orbit-core"><b>{selected || 'All'}</b></div>
    {rings.filter(ring => ring.length).map((ring, index) => <div className={'orbit-ring orbit-ring-' + index} key={index}>
      {ring.map((code, i) => <button key={code} type="button" className="orbit-item" aria-label={markets[code]} aria-pressed={selected === code} title={markets[code]} onClick={() => onSelect(selected === code ? '' : code)}
        style={{ '--angle': (i * 360 / ring.length + 22) + 'deg' } as CSSProperties}><span><b>{code}</b></span></button>)}
    </div>)}
  </div>;
}
