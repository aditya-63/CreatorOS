import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Bell, ChartNoAxesCombined, Check, ChevronDown, Command, Compass, LayoutDashboard, Moon, Orbit, Settings2, Sparkles, Sun, Wallet, X } from 'lucide-react';
import { Business } from './business';
import { Discovery, Onboarding, Overview, Persona, Recommendations, Research } from './content';
import { Performance } from './performance';
import { balance, defaults, due, isoDay, money, showDate, status, type Feed, type Run, type Workspace } from './data';
import { Globe } from './effects';
import { CreatorPhone3D, CrystalSculpture3D, SingularityUniverse3D, SplashLoader } from './components/Glass3D';
import { Badge, Context, Empty, Field, Heading, Link, Panel, Readout, request, useApp } from './ui';
import './style.css';

const destinations = [
  ['/dashboard', 'Overview', LayoutDashboard], ['/content/discovery', 'Trend discovery', Compass],
  ['/content/recommendations', 'Daily Top 10', Sparkles], ['/performance/analytics', 'Performance', ChartNoAxesCombined],
  ['/business/deals', 'Brand deals', Wallet],
] as const;
const active = (path: string, to: string) => path === to || path.startsWith(to + '/') || (
  to.startsWith('/performance') && path.startsWith('/performance/') || to.startsWith('/business') && path.startsWith('/business/'));
const currentPath = () => location.pathname.replace(/\/+$/, '') || '/dashboard';
const links = [
  ['/content/persona','Creator persona'], ['/content/research','Research sources'], ['/performance/videos','Tracked videos'],
  ['/business/payments','Payments'], ['/business/revenue','Revenue analytics'], ['/business/planning','Revenue planning'],
  ['/agents','Agent settings'], ['/settings','Workspace settings'],
];

function Shell({ theme, setTheme, children }: { theme: string; setTheme: (theme: string) => void; children: ReactNode }) {
  const { path, workspace, notice, tell } = useApp();
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => { if (!menu.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); menu.current?.querySelector('button')?.focus(); } };
    document.addEventListener('pointerdown', close); document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', escape); };
  }, [open]);
  return <>
    <a className="skip" href="#main">Skip to main content</a>
    <SingularityUniverse3D theme={theme} />
    <CreatorPhone3D path={path} />
    <header className="topbar"><div className="header-shell">
      <Link className="brand" to="/dashboard"><span className="brand-mark"><Orbit size={22} strokeWidth={1.6} /></span><span>Creator<span className="brand-os">OS</span></span></Link>
      <div className="header-meta">
        <span className="header-pill"><Orbit size={13} /> Singularity Creator Universe</span>
      </div>
    </div></header>
    <main className="main shell" id="main">{children}</main>
    <footer className="footer shell"><span><Orbit size={14} /> CreatorOS</span><span>Local creator workspace</span><Link to="/settings"><Settings2 size={15} /> Settings</Link></footer>
    <div className="floating-dock-wrap">
      <nav aria-label="Workspace sections" className="floating-dock">
        <div className="dock-links">
          {destinations.map(([to, label, Icon]) => (
            <Link key={to} to={to} title={label} className={active(path, to) ? 'nav-active' : ''}>
              <Icon size={17} />
              <span>{label}</span>
            </Link>
          ))}
        </div>
        <div className="dock-divider" aria-hidden="true" />
        <div className="dock-actions">
          <button className="icon-button theme-toggle" type="button" aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} title={theme === 'dark' ? 'Light theme' : 'Dark theme'} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? <Sun size={18} /> : <Moon size={17} />}</button>
          <Link to="/notifications" className="icon-button notification" title="Notifications"><Bell size={17} /><span className="visually-hidden">Notifications</span></Link>
          <div className="profile" ref={menu}>
            <button className="profile-button" aria-label="Workspace menu" aria-expanded={open} type="button" onClick={() => setOpen(!open)}><span className="avatar">{workspace.persona.name.split(' ').filter(Boolean).slice(0, 2).map(word => word[0].toUpperCase()).join('') || 'C'}</span><ChevronDown className="profile-chevron" size={14} /></button>
            {open && <div className="dropdown dock-dropdown"><div className="profile-name"><strong>{workspace.persona.name}</strong><small>Local workspace</small></div>{links.map(([to,label]) => <div key={to} onClick={() => setOpen(false)}><Link to={to}>{label}</Link></div>)}</div>}
          </div>
        </div>
      </nav>
    </div>
    {notice && <div className="toast" role="status"><span>{notice}</span><button type="button" className="icon-button" aria-label="Dismiss message" onClick={() => tell('')}><X size={17} /></button></div>}
  </>;
}

function Settings({ agents = false }: { agents?: boolean }) {
  const { workspace, save } = useApp();
  const [provider, setProvider] = useState(workspace.provider);
  const [model, setModel] = useState(workspace.model);
  const [sample, setSample] = useState(workspace.sample);
  const [timezone, setTimezone] = useState(workspace.persona.timezone);
  const zones = ['Asia/Kolkata','UTC','America/New_York','America/Los_Angeles','Europe/London','Europe/Berlin','Asia/Tokyo','Australia/Sydney'];
  return <>
    <Heading title={agents ? 'Content agents' : 'Workspace settings'} subtitle={agents ? 'Choose the local decision provider for ranking and review past runs.' : 'Manage workspace preferences and example data.'} />
    <div className="split">
      <Panel title={agents ? 'Ranking provider' : 'Workspace preferences'}>
        <form className="form-grid" onSubmit={e => { e.preventDefault(); void save(current => agents ? { ...current, provider, model: model.trim() } : { ...current, sample, persona: { ...current.persona, timezone } }, 'Settings saved.'); }}>
          {agents ? <>
            <Field label="Provider"><select value={provider} onChange={e => setProvider(e.target.value)}><option value="ollaya">Ollaya · local decision model</option><option value="rubric">Local scoring rubric</option><option value="jev">JEV · configured model tag</option></select></Field>
            {provider === 'ollaya' && <Field label="Installed Ollaya model tag"><input required pattern="[a-zA-Z0-9_./:\-]+" value={model} onChange={e => setModel(e.target.value)} /></Field>}
            <div className="full-field muted">{provider === 'ollaya' ? 'Uses the Ollaya daemon at 127.0.0.1:11435. Briefs use editable story templates.' : provider === 'jev' ? 'Uses the Ollaya model tag configured in JEV_MODEL on the local server.' : 'Ranks with topic relevance and source momentum. This mode runs offline after evidence is collected.'}</div>
          </> : <>
            <Field label="Workspace timezone"><select value={timezone} onChange={e => setTimezone(e.target.value)}>{zones.map(zone => <option key={zone}>{zone}</option>)}</select></Field>
            <label className="check"><input type="checkbox" checked={sample} onChange={e => setSample(e.target.checked)} /> Show sample data in empty views</label>
          </>}
          <div className="form-actions"><button className="button primary"><Check size={16} /> Save settings</button></div>
        </form>
      </Panel>
      <Panel title={agents ? 'Decision runtime' : 'Local storage'} className="agent-card" action={<span className="section-icon"><Command size={17} /></span>}>
        <CrystalSculpture3D variant={agents ? 'torus' : 'prism'} height={176} />
        <div className="spacer" />
        <Globe wire /><Readout name="Workspace" value="Local SQLite" />{agents ? <Readout name="Decision interface" value="Ollaya /api/decide" /> : <Readout name="Time zone" value={workspace.persona.timezone} />}
      </Panel>
    </div>
    {agents && <Panel title="Run history">{workspace.runs.length ? <div className="table-wrap"><table><thead><tr><th>Run time</th><th>Ranker</th><th>Validator</th><th>Eligible</th></tr></thead><tbody>{workspace.runs.map(run => <tr key={run.id}><td>{showDate(run.generatedAt, workspace.persona.timezone, true)}</td><td>{run.model}</td><td>{run.validator}</td><td>{run.suggestions.length}</td></tr>)}</tbody></table></div> : <Empty>No live recommendation runs yet.</Empty>}</Panel>}
  </>;
}

function Notifications() {
  const { workspace } = useApp();
  const now = isoDay(workspace.persona.timezone);
  const overdue = workspace.deals.filter(deal => status(deal, now) === 'Overdue').sort((a, b) => due(a).localeCompare(due(b)));
  return <><Heading title="Activity" subtitle="Review workspace reminders and recent source updates." />
  <Panel title="Payment reminders">{overdue.length ? overdue.map(deal => <Readout key={deal.id} name={deal.brand + ' · Due ' + showDate(due(deal))} value={<Link className="quiet-link" to={'/business/deals/' + deal.id + '/communications'}>{money(balance(deal), deal.currency)} overdue</Link>} />) : <Empty>No overdue payment reminders.</Empty>}</Panel>
  <Panel title="Recent runs and source updates">
    {workspace.feed && <Readout name="Google Trends refreshed" value={showDate(workspace.feed.fetchedAt, workspace.persona.timezone, true)} />}
    {workspace.runs.map(run => <Readout key={run.id} name={run.suggestions.length + ' eligible recommendations'} value={showDate(run.generatedAt, workspace.persona.timezone, true)} />)}
    {!workspace.feed && !workspace.runs.length && <Empty>No live workspace activity yet.</Empty>}
  </Panel></>;
}

function Page({ path }: { path: string }) {
  if (path === '/dashboard') return <Overview />;
  if (path.startsWith('/content/discovery') || path.startsWith('/content/trends')) return <Discovery />;
  if (path.startsWith('/content/recommendations')) return <Recommendations />;
  if (path === '/content/persona') return <Persona />;
  if (path.startsWith('/onboarding/')) return <Onboarding />;
  if (path === '/content/research' || path === '/settings/integrations') return <Research />;
  if (path.startsWith('/performance/')) return <Performance />;
  if (path.startsWith('/business/')) return <Business />;
  if (path === '/notifications') return <Notifications />;
  if (path.startsWith('/agents')) return <Settings key="agents" agents />;
  if (path === '/settings/profile') return <Persona />;
  if (path === '/settings') return <Settings key="workspace" />;
  return <><Heading title="Page unavailable" subtitle="Return to your creator workspace." /><Link className="button" to="/dashboard">Open overview</Link></>;
}

function App() {
  const [path, setPath] = useState(currentPath);
  const [theme, setTheme] = useState(() => localStorage.getItem('creatoros-theme') === 'light' ? 'light' : 'dark');
  const [workspace, setWorkspace] = useState<Workspace>(defaults);
  const [busy, setBusy] = useState('');
  const [notice, tell] = useState('');
  const [ready, setReady] = useState(false);
  const [splashDone, setSplashDone] = useState(false);
  const [loadError, setLoadError] = useState('');
  const state = useRef({ workspace: defaults, revision: 0 });
  const storageMode = useRef<'server' | 'browser'>('server');
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const job = useRef(false);
  function load() {
    setLoadError('');
    return request<{ workspace: Partial<Workspace>; revision: number; storage?: 'server' | 'browser' }>('/api/workspace').then(data => {
      if (data.storage === 'browser') {
        storageMode.current = 'browser';
        let saved: Partial<Workspace> = {};
        try {
          const raw = localStorage.getItem('creatoros-workspace');
          if (raw) saved = JSON.parse(raw) as Partial<Workspace>;
        } catch { saved = {}; }
        const merged = { ...defaults, ...saved };
        state.current = { workspace: merged, revision: data.revision };
        setWorkspace(merged); setReady(true);
        return;
      }
      storageMode.current = 'server';
      const merged = { ...defaults, ...data.workspace };
      state.current = { workspace: merged, revision: data.revision };
      setWorkspace(merged); setReady(true);
    }, error => setLoadError(error.message));
  }
  useEffect(() => { void load(); }, []);
  useEffect(() => {
    const onPop = () => setPath(currentPath());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('creatoros-theme', theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#020205' : '#f4f3f6');
  }, [theme]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => tell(''), 6500);
    return () => window.clearTimeout(timer);
  }, [notice]);
  function navigate(to: string) {
    if (location.pathname + location.search !== to) history.pushState(null, '', to);
    const next = currentPath();
    setPath(next);
    if (!(path.startsWith('/content/recommendations') && next.startsWith('/content/recommendations'))) window.scrollTo(0, 0);
  }
  function save(update: (current: Workspace) => Workspace, message = '') {
    const operation = queue.current.then(async () => {
      try {
        const next = update(state.current.workspace);
        if (storageMode.current === 'browser') {
          localStorage.setItem('creatoros-workspace', JSON.stringify(next));
          state.current = { workspace: next, revision: state.current.revision + 1 };
        } else {
          const data = await request<{ revision: number }>('/api/workspace', { revision: state.current.revision, workspace: next });
          state.current = { workspace: next, revision: data.revision };
        }
        setWorkspace(next);
        if (message) tell(message);
        return true;
      } catch (error) { tell((error as Error).message); return false; }
    });
    queue.current = operation;
    return operation;
  }
  async function perform(kind: string, operation: () => Promise<void>) {
    if (job.current) return;
    job.current = true; setBusy(kind);
    try { await operation(); } catch (error) { tell((error as Error).message); }
    finally { job.current = false; setBusy(''); }
  }
  const refresh = () => perform('refresh', async () => {
    const feed = await request<Feed>('/api/discovery', {});
    await save(current => ({ ...current, feed }), feed.trends.length + ' topics collected.');
  });
  const generate = (keyword: string) => perform('generate', async () => {
    await queue.current;
    const { provider, model, persona, feed } = state.current.workspace;
    if (!feed) throw Error('Refresh discovery before generating recommendations.');
    if (!persona.niche) throw Error('Set a creator niche before generating recommendations.');
    const run = await request<Run>('/api/recommendations', storageMode.current === 'browser' ? { provider, model, keyword, feed, persona } : { provider, model, keyword });
    if (await save(current => ({ ...current, runs: [run, ...current.runs].slice(0, 25) }), run.suggestions.length + ' eligible recommendations generated.')) {
      navigate('/content/recommendations');
    }
  });
  const branch = path.startsWith('/content/recommendations') ? '/content/recommendations' : path;
  return <Context.Provider value={{ path, navigate, workspace, save, refresh, generate, busy, notice, tell }}>
    {!splashDone && !loadError && <SplashLoader ready={ready} theme={theme} onDone={() => setSplashDone(true)} />}
    <div className={`app-stage ${splashDone || loadError ? 'app-stage-ready' : ''}`}>
      <Shell theme={theme} setTheme={setTheme}>
        {ready ? <Page key={branch} path={path} /> : loadError ? <Panel title="Workspace unavailable"><Empty>{loadError}</Empty><button className="button primary" onClick={() => void load()}>Retry</button></Panel> : <p role="status" className="loading"><Orbit /> Opening workspace…</p>}
      </Shell>
    </div>
  </Context.Provider>;
}

createRoot(document.getElementById('root')!).render(<App />);
