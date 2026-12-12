import { useMemo, useState } from 'react';
import { Activity, Bookmark, CalendarDays, CircleDollarSign, Compass, Crosshair, FileText, Globe2, Layers3, ListFilter, MapPin, Radio, RefreshCw, Search, Sparkles, TrendingUp, X } from 'lucide-react';
import { balance, compact, demoDeals, demoRun, demoTopics, demoVideos, due, isoDay, markets, money, sampleTrends, showDate, status, type Idea, type Trend, type Workspace } from './data';
import { Globe, Gyroscope } from './effects';
import { Badge, Empty, Field, Heading, Link, Meter, Panel, Readout, Stats, useApp } from './ui';

const discovery = '/content/discovery';
const recommendations = '/content/recommendations';
const dealsPath = '/business/deals';
type ViralIncident = {
  id: string;
  place: string;
  region: string;
  lat: number;
  lng: number;
  title: string;
  platform: string;
  views: string;
  velocity: string;
  summary: string;
  color: string;
};

const viralIncidents: ViralIncident[] = [
  {
    id: 'tokyo',
    place: 'Tokyo, Japan',
    region: 'Shibuya · 35.68° N, 139.65° E',
    lat: 35.6762,
    lng: 139.6503,
    title: 'Shibuya 3D Billboard & AR Streetwear Drop',
    platform: 'TikTok · YouTube Shorts',
    views: '14.2M views',
    velocity: '+340% velocity',
    summary: 'Creator POV clips of synchronized anamorphic street displays triggered 18.4k remixes in 24h.',
    color: '#8AB4E8',
  },
  {
    id: 'la',
    place: 'Los Angeles, USA',
    region: 'Hollywood · 34.05° N, 118.24° W',
    lat: 34.0522,
    lng: -118.2437,
    title: 'Rooftop Live Synth-Pop Session & Breakdown',
    platform: 'YouTube · Instagram Reels',
    views: '22.8M views',
    velocity: '+410% velocity',
    summary: 'One-take sunset stem-mixing reel crossed creator audio charts and sparked 9.2k duets.',
    color: '#E5C995',
  },
  {
    id: 'london',
    place: 'London, UK',
    region: 'South Bank · 51.51° N, 0.13° W',
    lat: 51.5072,
    lng: -0.1276,
    title: 'Thames Drone Light-Show Time-Lapse',
    platform: 'X · Instagram',
    views: '9.6M views',
    velocity: '+275% velocity',
    summary: '4K hyperlapse of riverside drone choreography shared across tech and filmmaking feeds.',
    color: '#9B8AEF',
  },
  {
    id: 'mumbai',
    place: 'Mumbai, India',
    region: 'Bandra · 19.08° N, 72.88° E',
    lat: 19.0760,
    lng: 72.8777,
    title: 'Monsoon Street-Food POV Micro-Doc',
    platform: 'YouTube Shorts · Reels',
    views: '18.4M views',
    velocity: '+390% velocity',
    summary: 'Binaural rain-sound cooking reel surged across South Asia with 94% completion rate.',
    color: '#8AB4E8',
  },
  {
    id: 'seoul',
    place: 'Seoul, South Korea',
    region: 'Seongsu · 37.57° N, 126.98° E',
    lat: 37.5665,
    lng: 126.9780,
    title: '24h Seongsu Pop-Up Studio Challenge',
    platform: 'TikTok · X',
    views: '11.9M views',
    velocity: '+310% velocity',
    summary: 'Behind-the-scenes creator build vlog drove 420k saves and rapid brand-collab inquiries.',
    color: '#72C6A0',
  },
  {
    id: 'saopaulo',
    place: 'São Paulo, Brazil',
    region: 'Paulista · 23.55° S, 46.63° W',
    lat: -23.5505,
    lng: -46.6333,
    title: 'Paulista Rooftop Beat-Switch Trend',
    platform: 'TikTok · Reels',
    views: '8.7M views',
    velocity: '+260% velocity',
    summary: 'City-skyline transition audio template adopted by 31k Latin American creators.',
    color: '#C5AA85',
  },
  {
    id: 'dubai',
    place: 'Dubai, UAE',
    region: 'Downtown · 25.20° N, 55.27° E',
    lat: 25.2048,
    lng: 55.2708,
    title: 'Skyline Hyperlapse & Camera-Rig Breakdown',
    platform: 'YouTube · Instagram',
    views: '7.4M views',
    velocity: '+230% velocity',
    summary: '360-gimbal gear breakdown reel became top-saved cinematography tutorial this week.',
    color: '#E5C995',
  },
];

function Radar() {
  const { workspace } = useApp();
  const [selectedIncident, setSelectedIncident] = useState<ViralIncident | null>(null);
  const active = useMemo(() => [...new Set(workspace.feed?.trends.flatMap(item => item.markets) ?? [])], [workspace.feed]);
  const markers = useMemo(
    () => viralIncidents.map(item => ({ id: item.id, lat: item.lat, lng: item.lng, label: item.place, color: item.color })),
    [],
  );
  const focusTarget = useMemo(
    () => (selectedIncident ? { lat: selectedIncident.lat, lng: selectedIncident.lng } : null),
    [selectedIncident],
  );

  return <section className="radar live-radar">
    <div className="radar-art">
      <Globe
        active={active}
        markers={markers}
        focusTarget={focusTarget}
        selectedMarkerId={selectedIncident?.id ?? null}
        onMarkerClick={marker => {
          const found = viralIncidents.find(item => item.id === marker.id) ?? null;
          setSelectedIncident(found);
        }}
      />
    </div>
    <div className="radar-head">
      <div className="radar-title-card">
        <h2><Radio size={18} /> Global viral incident radar</h2>
        <p>{selectedIncident ? `${selectedIncident.place} · Zoomed to tracked incident` : 'Click any glowing beacon on the globe to zoom in and inspect tracked viral incidents'}</p>
      </div>
      <div className="radar-controls">
        {selectedIncident && (
          <button type="button" className="button radar-button" onClick={() => setSelectedIncident(null)}>
            <X size={15} /> Reset zoom
          </button>
        )}
        <Link className="button radar-button" to={discovery}><Compass size={16} /> Explore trends</Link>
      </div>
    </div>

    {selectedIncident && (
      <div className="radar-incident" role="region" aria-label={`Viral incident in ${selectedIncident.place}`}>
        <div className="radar-incident-head">
          <span className="radar-live"><MapPin size={12} /> {selectedIncident.region}</span>
          <button type="button" className="radar-close" aria-label="Close incident" onClick={() => setSelectedIncident(null)}>
            <X size={15} />
          </button>
        </div>
        <h3>{selectedIncident.title}</h3>
        <p>{selectedIncident.summary}</p>
        <div className="radar-incident-meta">
          <Badge tone="mint">{selectedIncident.views}</Badge>
          <Badge tone="amber">{selectedIncident.velocity}</Badge>
          <span className="radar-platform">{selectedIncident.platform}</span>
        </div>
      </div>
    )}

    <div className="radar-bottom">
      <div className="radar-readout" aria-live="polite">
        <div className="radar-live"><Crosshair size={12} /> {selectedIncident ? 'LOCKED LOCATION' : `${viralIncidents.length} LIVE INCIDENTS TRACKED`}</div>
        <strong>{selectedIncident ? `${selectedIncident.place} · ${selectedIncident.views}` : 'Select a beacon or city below'}</strong>
        <small>{selectedIncident ? selectedIncident.platform : 'Click any marker on the 3D globe to zoom into that place.'}</small>
      </div>
      <div className="radar-place-pills" aria-label="Tracked viral incident locations">
        {viralIncidents.map(item => (
          <button
            key={item.id}
            type="button"
            className={`radar-place-pill ${selectedIncident?.id === item.id ? 'is-selected' : ''}`}
            onClick={() => setSelectedIncident(prev => (prev?.id === item.id ? null : item))}
          >
            <i />
            <span>{item.place.split(',')[0]}</span>
          </button>
        ))}
      </div>
    </div>
    <Gyroscope />
  </section>;
}

export function Overview() {
  const { workspace } = useApp();
  const { sample, persona, feed, runs } = workspace;
  const run = runs[0] || (sample && !feed ? demoRun : undefined);
  const ideas = (run?.suggestions || []).filter(idea => workspace.ideaState[idea.id] !== 'dismissed');
  const deals = workspace.deals.length ? workspace.deals : sample ? demoDeals : [];
  const today = !workspace.deals.length && sample ? '2026-12-11' : isoDay(persona.timezone);
  const outstanding = deals.filter(deal => balance(deal) > 0);
  const overdue = outstanding.filter(deal => status(deal, today) === 'Overdue').sort((a, b) => due(a).localeCompare(due(b)));
  const follow = overdue[0] || outstanding[0];
  const currencies = [...new Set(outstanding.map(deal => deal.currency))];
  const views = workspace.videos.length ? workspace.videos.reduce((sum, video) => sum + (video.measurements.at(-1)?.views || 0), 0) : sample ? demoVideos.reduce((sum, video) => sum + video.measurements[0].views, 0) : null;
  return <>
    <Heading title="Creator overview" subtitle={persona.niche + ' · ' + persona.language + ' ' + persona.format.toLowerCase()}>
      <Badge tone={sample && !feed ? 'mint' : ''}><i className="status-dot" />{sample && !feed ? 'Sample workspace' : 'Local workspace'}</Badge><span className="heading-date"><CalendarDays size={15} />{showDate(sample && !feed ? '2026-12-11' : isoDay(persona.timezone))}</span>
    </Heading>
    <div className="overview-grid">
      <Radar />
      <div className="stack overview-aside">
        <Panel title="Top opportunities" subtitle="Your highest-ranked content ideas" className="opportunities" action={<span className="section-icon"><Sparkles size={18} /></span>}>
          {ideas.length ? <div className="opportunity-list">{ideas.slice(0, 3).map((idea, i) => <Link key={idea.id} to={recommendations + '/' + idea.id} className="opportunity">
            <span className="rank">{String(i + 1).padStart(2, '0')}</span><span className="opportunity-name"><strong>{idea.title}</strong><small>{idea.source} · {idea.id.startsWith('sample-') ? demoTopics.find(topic => topic[0] === idea.title)?.[4] : idea.refs.length} references</small></span>
            <span className="score">{idea.score.toFixed(1)}</span>
          </Link>)}</div> : <Empty>No recommendations yet.</Empty>}
          <Link className="button full subtle" to={recommendations}><Layers3 size={15} /> View all recommendations</Link>
        </Panel>
        <Panel title="Payment follow-up" className="follow" action={<Badge tone={overdue.length ? 'amber' : 'mint'}>{overdue.length ? overdue.length + ' overdue' : 'On track'}</Badge>}>
          {follow ? <><div className="follow-row"><span className="section-icon amber"><FileText size={18} /></span><div><strong>{follow.brand}</strong><small>Due {showDate(due(follow))} · {follow.draft ? 'Draft ready' : 'Open balance'}</small></div><strong>{money(balance(follow), follow.currency)}</strong></div>
            <Link className="quiet-link" to={follow.id.startsWith('sample-') ? dealsPath + '?id=' + follow.id : dealsPath + '/' + follow.id}>Open brand deals</Link></> : <Empty>No outstanding payments.</Empty>}
        </Panel>
      </div>
    </div>
    <Stats items={[
      { label: 'Trend signals', value: feed ? compact(feed.trends.reduce((sum, trend) => sum + trend.items.length, 0)) : sample ? '248' : '—', meta: feed ? 'Public search signals' : sample ? 'Last 6 days · Sample data' : 'Refresh trend discovery', icon: <Radio size={17} /> },
      { label: 'Video views', value: views === null ? '—' : compact(views), meta: workspace.videos.length ? 'Latest tracked snapshots' : sample ? 'Sample Instagram snapshots' : 'Add published videos', icon: <TrendingUp size={17} /> },
      { label: 'Outstanding balance', value: currencies.length === 1 ? money(outstanding.reduce((sum, deal) => sum + balance(deal), 0), currencies[0]) : currencies.length ? currencies.length + ' currencies' : '—', meta: overdue.length + ' overdue collaboration(s)', icon: <CircleDollarSign size={17} /> },
      { label: 'Recommendation run', value: runs[0] ? showDate(runs[0].generatedAt, persona.timezone).slice(0, 6) : sample ? '10:00' : '—', meta: runs[0] ? showDate(runs[0].generatedAt, persona.timezone, true) : sample ? 'Sample run · IST' : 'Run on demand', icon: <Activity size={17} /> },
    ]} />
  </>;
}

export function Discovery() {
  const { workspace, refresh, busy, path } = useApp();
  const [query, setQuery] = useState('');
  const [source, setSource] = useState('');
  const [country, setCountry] = useState('');
  const [chosen, setChosen] = useState(path.split('/')[3] || '');
  const feed = workspace.feed;
  const trends = feed?.trends ?? (workspace.sample ? sampleTrends : []);
  const countries = [...new Set(trends.flatMap(trend => trend.markets))];
  const sources = [...new Set(trends.map(trend => trend.source))];
  const filtered = trends.filter(trend => trend.title.toLowerCase().includes(query.trim().toLowerCase()) && (!source || source === trend.source) && (!country || trend.markets.includes(country)));
  const detail = filtered.find(trend => trend.id === chosen) || filtered[0];
  const liveMatches = new Set(workspace.runs.flatMap(run => run.suggestions.map(idea => idea.id)));
  return <>
    <Heading title="Trend discovery" subtitle="Explore regional signals and inspect the evidence behind each topic."><button type="button" className="button primary" disabled={!!busy} onClick={() => void refresh()}><RefreshCw size={16} className={busy === 'refresh' ? 'spin' : ''} />{busy === 'refresh' ? 'Refreshing…' : 'Refresh live trends'}</button></Heading>
    <Stats items={[
      { label: 'Signals collected', value: trends.reduce((sum, trend) => sum + trend.items.length, 0), meta: feed ? 'Fetched within the last 144 hours' : 'Sample evidence' },
      { label: 'Topic clusters', value: trends.length, meta: feed ? 'Grouped by search topic' : 'Sample topics', icon: <Layers3 size={17} /> },
      { label: 'Markets sampled', value: countries.length, meta: 'Geographic attribution', icon: <Globe2 size={17} /> },
      { label: 'Active sources', value: sources.length, meta: feed ? feed.coverage.filter(market => market.available).length + ' of ' + feed.coverage.length + ' feeds reached' : 'Illustrative coverage', icon: <Radio size={17} /> },
    ]} />
    <div className="split">
      <Panel title="Trending topics" subtitle={feed ? 'Last fetched ' + showDate(feed.fetchedAt, workspace.persona.timezone, true) : workspace.sample ? 'Sample workspace · 6–11 December 2026' : 'Refresh to load public search interest.'}>
        <div className="filters">
          <label className="search"><Search size={17} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search topics" aria-label="Search topics" /></label>
          <select aria-label="Lead source" value={source} onChange={e => setSource(e.target.value)}><option value="">All sources</option>{[...new Set([...sources, source].filter(Boolean))].map(name => <option key={name}>{name}</option>)}</select>
          <select aria-label="Market" value={country} onChange={e => setCountry(e.target.value)}><option value="">All markets</option>{countries.map(code => <option key={code} value={code}>{markets[code]}</option>)}</select>
        </div>
        {filtered.length ? <div className="table-wrap"><table><thead><tr><th>Topic</th><th>Lead source</th><th>Signals</th><th>Momentum</th></tr></thead>
          <tbody>{filtered.slice(0, 120).map(trend => <tr key={trend.id} className={detail?.id === trend.id ? 'selected' : ''}><td><button className="text-button" aria-pressed={detail?.id === trend.id} onClick={() => setChosen(trend.id)}>{trend.title}</button></td><td>{trend.source}</td><td>{trend.items.length}</td><td><div className="table-meter"><Meter name="Relative momentum" value={trend.momentum} /><strong>{trend.momentum}</strong></div></td></tr>)}</tbody></table></div> : <Empty>{trends.length ? 'No topics match these filters.' : 'No trends have been collected.'}</Empty>}
        {filtered.length > 120 && <p className="muted">Showing 120 of {filtered.length} results. Refine the filters to see more.</p>}
      </Panel>
      <Panel title="Topic intelligence" className="detail" action={<span className="section-icon"><Crosshair size={16} /></span>}>
        {detail ? <TrendDetail trend={detail} associated={!feed || liveMatches.has(detail.id)} sample={!feed} /> : <Empty>Select a topic to inspect its evidence.</Empty>}
      </Panel>
    </div>
    {feed && <Panel title="Source coverage" subtitle="Search signals measure search activity. Platform views, creator counts and retention are unavailable for this feed."><div className="chips">{feed.coverage.map(item => <Badge key={item.country} tone={item.available ? 'mint' : 'amber'}>{markets[item.country]} · {item.available ? 'Available' : 'Unavailable'}</Badge>)}</div></Panel>}
  </>;
}
function TrendDetail({ trend, sample, associated }: { trend: Trend; sample: boolean; associated: boolean }) {
  const { workspace } = useApp();
  const refs = [...new Map(trend.items.flatMap(item => item.articles).map(article => [article.url, article])).values()];
  const dates = trend.items.map(item => item.at).sort();
  return <div className="detail-body"><h3>{trend.title}</h3><Badge tone="mint">{trend.source}</Badge>
    <Readout name="Relative momentum" value={trend.momentum + ' / 100'} /><Meter value={trend.momentum} name="Relative momentum" />
    <h4>Observed activity</h4><p>{trend.items.length} {sample ? 'sample signals' : 'search observations'} across {trend.markets.map(code => markets[code]).join(', ')}.</p>
    <Readout name="Evidence window" value={showDate(dates[0], workspace.persona.timezone)} />
    {dates.at(-1) !== dates[0] && <Readout name="Latest observation" value={showDate(dates.at(-1)!, workspace.persona.timezone)} />}
    <h4>Possible content angle</h4><p>Explain what triggered interest in this topic and what your audience can take away.</p>
    {!!refs.length && <ul className="sources">{refs.map(ref => <li key={ref.url}><a href={ref.url} target="_blank" rel="noreferrer">{ref.title}</a></li>)}</ul>}
    {associated && <Link className="button primary" to={recommendations + '/' + trend.id}><Sparkles size={16} /> View opportunity</Link>}
  </div>;
}

export function Recommendations() {
  const { workspace, busy, generate, path, save } = useApp();
  const [saved, setSaved] = useState(false);
  const [planned, setPlanned] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [runId, setRunId] = useState('');
  const current = path.split('/')[3];
  const runs = [...workspace.runs, ...(workspace.sample ? [demoRun] : [])];
  const run = runs.find(item => item.id === runId) || runs.find(item => current && item.suggestions.some(idea => idea.id === current)) || workspace.runs[0] || (!workspace.feed && workspace.sample ? demoRun : undefined);
  const choices = (run?.suggestions ?? []).map((idea, i) => ({ idea, rank: i + 1 })).filter(({ idea }) => {
    const state = workspace.ideaState[idea.id];
    return state !== 'dismissed' && (!saved || state === 'saved') && (!planned || state === 'planned');
  });
  const idea = choices.find(item => item.idea.id === current)?.idea || choices[0]?.idea;
  return <>
    <Heading title="Daily Top 10" subtitle={'Ranked content opportunities for ' + workspace.persona.niche + ' · ' + workspace.persona.language + '.'}><Badge tone="mint">{run ? run.suggestions.length + ' eligible' : 'No run yet'}</Badge></Heading>
    <Panel title="Recommendation run" subtitle={run ? showDate(run.generatedAt, workspace.persona.timezone, true) + ' · ' + run.model + ' · ' + run.validator : 'Refresh discovery, then generate ideas from the latest evidence.'}>
      <form className="filters" onSubmit={event => { event.preventDefault(); setRunId(''); void generate(keyword); }}>
        <label className="search"><Search size={16} /><input aria-label="Topic keywords" placeholder="Optional topics, separated by commas" value={keyword} onChange={e => setKeyword(e.target.value)} /></label>
        <button className="button primary" disabled={!!busy || !workspace.feed}><Sparkles size={16} />{busy === 'generate' ? 'Ranking topics…' : 'Generate recommendations'}</button>
        {!workspace.feed && <Link className="button" to={discovery}>Open discovery</Link>}
        {!!runs.length && <select aria-label="Recommendation run" value={run?.id || ''} onChange={e => setRunId(e.target.value)}>{!run && <option value="">Choose a run</option>}{runs.map(item => <option key={item.id} value={item.id}>{item.id === 'sample' ? 'Sample run' : showDate(item.generatedAt, workspace.persona.timezone, true)}</option>)}</select>}
      </form>
    </Panel>
    <div className="split">
      <Panel title="Ranked opportunities" subtitle={run ? run.candidates + ' candidates evaluated' : 'Run the agent to populate this list.'} action={<span className="section-icon"><ListFilter size={17} /></span>}>
        <div className="filters"><button className="button" aria-pressed={!saved && !planned} onClick={() => { setSaved(false); setPlanned(false); }}>All ideas</button><button className="button" aria-pressed={saved} onClick={() => { setSaved(!saved); setPlanned(false); }}><Bookmark size={15} /> Saved</button><button className="button" aria-pressed={planned} onClick={() => { setSaved(false); setPlanned(!planned); }}>Planned</button></div>
        {choices.length ? <div className="idea-list">{choices.map(({ idea: row, rank }) => <Link key={row.id} to={recommendations + '/' + row.id} className={'opportunity ' + (row.id === idea?.id ? 'selected' : '')}><span className="rank">{String(rank).padStart(2, '0')}</span><span className="opportunity-name"><strong>{row.title}</strong><small>{row.source} · {row.id.startsWith('sample-') ? demoTopics.find(topic => topic[0] === row.title)?.[4] : row.refs.length} references</small></span><span className="score">{row.score.toFixed(1)}</span></Link>)}</div> : <Empty>{saved ? 'No saved ideas in this run.' : planned ? 'No planned ideas in this run.' : 'No eligible ideas for this run.'}</Empty>}
        {!!run?.suggestions.some(item => workspace.ideaState[item.id] === 'dismissed') && <details className="chart-values"><summary>Dismissed ideas</summary>{run.suggestions.filter(item => workspace.ideaState[item.id] === 'dismissed').map(item => <p key={item.id}>{item.title} <button className="text-button" onClick={() => void save(current => ({ ...current, ideaState: { ...current.ideaState, [item.id]: '' } }), 'Idea restored.')}>Restore</button></p>)}</details>}
      </Panel>
      <Panel title="Opportunity brief" className="detail" action={<span className="section-icon"><Sparkles size={17} /></span>}>{idea ? <IdeaDetail idea={idea} /> : <Empty>Select an opportunity to see its brief.</Empty>}</Panel>
    </div>
  </>;
}
function IdeaDetail({ idea }: { idea: Idea }) {
  const { workspace, save, tell } = useApp();
  const state = workspace.ideaState[idea.id];
  const change = (next: string) => void save(current => ({ ...current, ideaState: { ...current.ideaState, [idea.id]: next } }), next ? 'Idea marked ' + next + '.' : 'Idea state cleared.');
  return <div className="detail-body"><h3>{idea.title}</h3>
    <div className="scorecards"><div><strong>{idea.score.toFixed(1)}<small> / 10</small></strong><span>Validator</span></div><div><strong>{idea.rankScore}<small> / 100</small></strong><span>Ranking</span></div></div>
    <Readout name="Persona fit" value={idea.fit[0].toUpperCase() + idea.fit.slice(1)} /><p>{idea.reason}</p>
    <h4>Opening hook</h4><blockquote lang={/[\u0C00-\u0C7F]/.test(idea.hook) ? 'te' : 'en'}>{idea.hook}</blockquote>
    <h4>Suggested structure</h4><ol>{idea.outline.map(line => <li key={line}>{line}</li>)}</ol>
    {!!idea.refs.length && <><h4>Supporting evidence</h4><ul className="sources">{idea.refs.map(ref => <li key={ref.url}><a href={ref.url} target="_blank" rel="noreferrer">{ref.title}</a></li>)}</ul></>}
    <div className="filters"><button className="button primary" onClick={() => change(state === 'saved' ? '' : 'saved')}><Bookmark size={16} />{state === 'saved' ? 'Unsave' : 'Save idea'}</button><button className="button" onClick={() => change(state === 'planned' ? '' : 'planned')}>{state === 'planned' ? 'Unplan' : 'Mark planned'}</button><button className="button" onClick={() => void navigator.clipboard.writeText([idea.title, idea.hook, ...idea.outline].join('\n')).then(() => tell('Outline copied.'), () => tell('Clipboard is unavailable.'))}>Copy outline</button><button className="button" onClick={() => change('dismissed')}>Dismiss</button></div>
    <Link className="quiet-link" to={discovery + '/' + idea.id + '/analysis'}>Inspect trend</Link>
  </div>;
}

export function Research() {
  const { workspace, refresh, busy } = useApp();
  return <><Heading title="Research sources" subtitle="Inspect source coverage and refresh the regional trend feeds." /><Panel title="Google Trends" subtitle="Public regional RSS feeds"><div className="chips">
    {Object.entries(markets).map(([code, name]) => {
      const coverage = workspace.feed?.coverage.find(item => item.country === code);
      return <Badge tone={coverage?.available ? 'mint' : ''} key={code}>{name} · {coverage ? coverage.available ? 'Available' : 'Unavailable' : 'Awaiting refresh'}</Badge>;
    })}
  </div><div className="filters spacer"><button className="button primary" disabled={!!busy} onClick={() => void refresh()}><RefreshCw size={16} />Refresh sources</button><Link className="button" to={discovery}>Browse topics</Link></div></Panel></>;
}

export function Persona() {
  const { workspace, save } = useApp();
  const { persona } = workspace;
  const [draft, setDraft] = useState(persona);
  return <><Heading title="Creator persona" subtitle="Define the audience and voice used for content recommendations."><Link className="button" to="/onboarding/account">Open guided setup</Link></Heading>
    <Panel title="Active creator profile"><form className="form-grid" onSubmit={async e => { e.preventDefault(); await save(current => activatePersona(current, draft), 'Creator persona saved.'); }}>
      {([['name','Creator name'],['niche','Niche'],['language','Language'],['format','Presentation style'],['audience','Audience'],['goal','Content goals']] as const).map(([key, label]) =>
        <Field key={key} label={label}><input value={draft[key]} required={key !== 'audience' && key !== 'goal'} maxLength={200} onChange={e => setDraft({ ...draft, [key]: e.target.value })} /></Field>)}
      <div className="form-actions"><button className="button primary">Save persona</button></div>
    </form></Panel>
    {!!workspace.personaHistory.length && <Panel title="Profile revisions">{workspace.personaHistory.map(({ at, profile }, i) => <Readout key={at + i} name={showDate(at, persona.timezone, true) + ' · ' + profile.niche + ' · ' + profile.language} value={<button className="button" onClick={() => setDraft(profile)}>Load into editor</button>} />)}</Panel>}
  </>;
}

const onboarding = [
  { route: 'account', heading: 'Creator identity', fields: [['name', 'Creator name']] },
  { route: 'audience', heading: 'Niche and audience', fields: [['niche', 'Niche'], ['audience', 'Audience']] },
  { route: 'format', heading: 'Language and format', fields: [['language', 'Language'], ['format', 'Presentation style']] },
  { route: 'goals', heading: 'Content goals', fields: [['goal', 'Content goals']] },
  { route: 'review', heading: 'Review creator profile', fields: [] },
] as const;

function activatePersona(current: Workspace, profile: Workspace['persona']): Workspace {
  if (JSON.stringify(current.persona) === JSON.stringify(profile)) return current;
  return { ...current, persona: profile, personaHistory: [{ at: new Date().toISOString(), profile: current.persona }, ...current.personaHistory].slice(0, 25) };
}

export function Onboarding() {
  const { workspace, path, save, navigate } = useApp();
  const index = Math.max(0, onboarding.findIndex(step => path.endsWith('/' + step.route)));
  const { heading, fields } = onboarding[index];
  const [draft, setDraft] = useState(workspace.onboarding || workspace.persona);
  const review = index === onboarding.length - 1;
  return <>
    <Heading title={heading} subtitle="Set up the creator profile that guides your recommendations."><Badge>Step {index + 1} of {onboarding.length}</Badge></Heading>
    <Panel title={review ? 'Profile summary' : 'Profile details'}>
      <form className="form-grid" onSubmit={async event => {
        event.preventDefault();
        const done = await save(current => review ? { ...activatePersona(current, draft), onboarding: undefined } : { ...current, onboarding: draft }, review ? 'Creator profile activated.' : 'Setup draft saved.');
        if (done) navigate(review ? '/dashboard' : '/onboarding/' + onboarding[index + 1].route);
      }}>
        {review ? <div className="full-field">{onboarding.flatMap(step => [...step.fields]).map(([key, label]) => <Readout key={key} name={label} value={draft[key] || '—'} />)}</div> :
          fields.map(([key, label]) => <Field key={key} label={label}><input required={key !== 'audience' && key !== 'goal'} maxLength={200} value={draft[key]} onChange={e => setDraft({ ...draft, [key]: e.target.value })} /></Field>)}
        <div className="filters form-actions"><button className="button primary">{review ? 'Activate profile' : 'Save and continue'}</button>
          {index > 0 && <button type="button" className="button" onClick={async () => { if (await save(current => ({ ...current, onboarding: draft }))) navigate('/onboarding/' + onboarding[index - 1].route); }}>Back</button>}
          <Link className="button" to="/content/persona">Exit setup</Link>
        </div>
      </form>
    </Panel>
  </>;
}
