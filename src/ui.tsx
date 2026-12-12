import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Activity, CircleAlert } from 'lucide-react';
import type { Workspace } from './data';
import { GlassCard3D } from './components/Glass3D';

export type AppContext = {
  path: string; navigate: (to: string) => void; workspace: Workspace; save: (update: (current: Workspace) => Workspace, message?: string) => Promise<boolean>;
  refresh: () => Promise<void>; generate: (keyword: string) => Promise<void>; busy: string; notice: string; tell: (message: string) => void;
};
export const Context = createContext<AppContext | null>(null);
export const useApp = () => useContext(Context)!;
export async function request<T>(url: string, body?: unknown): Promise<T> {
  const response = await fetch(url, body === undefined ? undefined : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw Error(data.error || 'The local server returned HTTP ' + response.status);
  }
  return response.json();
}
export function Link({ to, children, className = '', title }: { to: string; children: ReactNode; className?: string; title?: string }) {
  const { navigate, path } = useApp();
  return <a href={to} title={title} aria-current={path === to ? 'page' : undefined} className={className} onClick={event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault(); navigate(to);
  }}>{children}</a>;
}
export function Heading({ title, subtitle, children }: { title: string; subtitle: string; children?: ReactNode }) {
  return <div className="heading"><div><h1>{title}</h1><p>{subtitle}</p></div>{children && <div className="heading-actions">{children}</div>}</div>;
}
export function Panel({ title, subtitle, action, children, className = '' }: { title: string; subtitle?: string; action?: ReactNode; children?: ReactNode; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -24px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return <section ref={ref} className={`panel ${visible ? 'panel-in' : 'panel-out'} ${className}`}><div className="panel-head"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action}</div>{children}</section>;
}
export function Badge({ children, tone = '' }: { children: ReactNode; tone?: string }) { return <span className={'badge ' + tone}>{children}</span>; }
export function Empty({ children }: { children: ReactNode }) { return <div className="empty"><CircleAlert size={19} />{children}</div>; }
export function Stats({ items }: { items: { label: string; value: ReactNode; meta: string; icon?: ReactNode }[] }) {
  return <div className="stats">{items.map(({ label, value, meta, icon }) => <GlassCard3D key={label} intensity={7}><div className="panel stat"><div className="stat-label">{icon ?? <Activity size={16} />}<span>{label}</span></div><strong>{value}</strong><small>{meta}</small></div></GlassCard3D>)}</div>;
}
export function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="field"><span>{label}</span>{children}</label>; }
export function Meter({ value, name }: { value: number; name: string }) {
  return <div className="meter" role="meter" aria-label={name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)}><i style={{ width: Math.max(0, Math.min(100, value)) + '%' }} /></div>;
}
export function Readout({ name, value }: { name: string; value: ReactNode }) { return <div className="readout"><span>{name}</span><strong>{value}</strong></div>; }
export function Chart({ points, format, name }: { points: { label: string; value: number }[]; format: (value: number) => string; name: string }) {
  const width = 600, height = 170, max = Math.max(1, ...points.map(point => point.value));
  const coordinates = points.map(({ value }, i) => [points.length === 1 ? width / 2 : 5 + i * (width - 10) / (points.length - 1), height - 5 - value / max * (height - 14)]);
  const curve = coordinates.map(([x, y], i) => (i ? 'L' : 'M') + x + ',' + y).join(' ');
  if (!points.length) return <Empty>No data for this period.</Empty>;
  return <figure className="chart" aria-label={name}>
    <div className="chart-main"><div className="chart-scale"><span>{format(max)}</span><span>{format(max / 2)}</span><span>{format(0)}</span></div>
    <svg viewBox={'0 0 ' + width + ' ' + height} preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="chart-fill" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="var(--mint)" stopOpacity=".32" /><stop offset="1" stopColor="var(--mint)" stopOpacity=".02" /></linearGradient></defs>
      {[8, 84, 165].map(y => <path className="chart-grid" key={y} d={'M0,' + y + 'H600'} />)}
      <path fill="url(#chart-fill)" d={curve + ' L' + coordinates.at(-1)![0] + ',170 L' + coordinates[0][0] + ',170 Z'} />
      <path className="chart-line" d={curve} />
      {coordinates.map(([x, y], i) => <circle className="particle" key={i} cx={x} cy={y} r="3.5"><title>{points[i].label} · {format(points[i].value)}</title></circle>)}
    </svg></div>
    <div className="chart-labels">{points.map(({ label }, i) => (points.length <= 8 || i % Math.ceil(points.length / 6) === 0 || i === points.length - 1) && <span key={label}>{label}</span>)}</div>
    <details className="chart-values"><summary>Chart values</summary><ul>{points.map(point => <li key={point.label}>{point.label} · {format(point.value)}</li>)}</ul></details>
  </figure>;
}
