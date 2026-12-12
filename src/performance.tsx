import { useState, type FormEvent } from 'react';
import { Bookmark, Eye, Plus, Radio, Timer } from 'lucide-react';
import { compact, comparable, demoVideos, isoDay, showDate, type Measurement, type Video } from './data';
import { Badge, Chart, Empty, Field, Heading, Link, Meter, Panel, Readout, Stats, useApp } from './ui';

const videoPath = '/performance/videos';
const formats = ['Explainer','Tutorial','Listicle','Story','Interview','Other'];
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const report = (value: number | null | undefined, pct = false) => value == null ? '—' : pct ? value.toFixed(1).replace(/\.0$/, '') + '%' : compact(value);
const valuesFor = (videos: Video[], key: keyof Pick<Measurement, 'views' | 'reach' | 'saves' | 'retention'>) =>
  videos.flatMap(video => { const metric = comparable(video)?.[key]; return metric == null ? [] : [metric]; });
export function Performance() {
  const { workspace, path } = useApp();
  const [period, setPeriod] = useState(7);
  const sample = workspace.sample && !workspace.videos.length;
  const videos = sample ? demoVideos : workspace.videos;
  const zone = workspace.persona.timezone;
  const today = sample ? '2026-12-11' : isoDay(zone);
  const [, , section, id] = path.split('/');
  if (id === 'new') return <TrackVideo />;
  if (id) {
    const selected = videos.find(video => video.id === id);
    return selected ? <VideoDetails video={selected} sample={sample} /> : <><Heading title="Video unavailable" subtitle="This tracked video could not be found." /><Link className="button" to={videoPath}>Back to videos</Link></>;
  }
  if (section === 'videos') return <><Heading title="Tracked videos" subtitle="Review published videos and record new measurements."><Link className="button primary" to={videoPath + '/new'}><Plus size={16} /> Track video</Link></Heading>
    <Panel title="Published videos" subtitle={sample ? 'Sample metrics · 72-hour snapshots' : 'Comparable snapshots captured within three hours of 72 hours after publication.'}><VideoTable videos={videos} /></Panel></>;
  const cutoff = new Date(Date.parse(today) - (period - 1) * 86400_000).toISOString().slice(0, 10);
  const localDay = (video: Video) => video.date.length === 10 ? video.date : isoDay(zone, new Date(video.date));
  const cohort = videos.filter(video => localDay(video) >= cutoff && localDay(video) <= today);
  const byDay = [...new Set(cohort.filter(comparable).map(localDay))].sort().map(date => ({ label: showDate(date).slice(0, 6), value: valuesFor(cohort.filter(video => localDay(video) === date), 'views').reduce((sum, n) => sum + n, 0) }));
  const retention = formats.map(format => ({ format, measured: valuesFor(cohort.filter(item => item.format === format), 'retention') })).filter(group => group.measured.length);
  const metrics = [
    { key: 'views', label: 'Views', icon: <Eye size={17} /> },
    { key: 'reach', label: 'Reach', icon: <Radio size={17} /> },
    { key: 'saves', label: 'Saves', icon: <Bookmark size={17} /> },
    { key: 'retention', label: 'Average viewed', icon: <Timer size={17} /> },
  ] as const;
  return <>
    <Heading title="Creator performance" subtitle="Compare your formats at the same post age.">
      {sample && <Badge>Sample data</Badge>}<div className="segmented">{[7,30].map(days => <button type="button" key={days} aria-pressed={period === days} onClick={() => setPeriod(days)}>{days} days</button>)}</div><Link className="button primary" to={videoPath + '/new'}><Plus size={16} /> Track video</Link>
    </Heading>
    <Stats items={metrics.map(({ key, label, icon }) => {
      const values = valuesFor(cohort, key);
      const metric = values.length ? key === 'retention' ? mean(values) : values.reduce((a, b) => a + b, 0) : null;
      return { label, icon, value: report(metric, key === 'retention'), meta: values.length + ' measured posts · ' + period + ' days' };
    })} />
    <div className="split">
      <Panel title="Views by publish date" subtitle="Views measured 72 hours after publication"><Chart points={byDay} format={compact} name="Views from comparable snapshots, grouped by publish date" /></Panel>
      <Panel title="Retention by format" subtitle="Average viewed · Comparable 72-hour snapshots">
        {retention.length ? <div className="retention">{retention.map(({ format, measured }) => <div key={format}><Readout name={format} value={report(mean(measured), true)} /><Meter value={mean(measured)} name={format + ' average viewed'} /><small>{measured.length} measured {measured.length === 1 ? 'video' : 'videos'}</small></div>)}</div> : <Empty>No comparable retention measurements.</Empty>}
      </Panel>
    </div>
    <Panel title="Published videos" subtitle="All tracked videos · Comparable 72-hour snapshots" action={<Link className="button" to={videoPath}>Manage videos</Link>}><VideoTable videos={videos} /></Panel>
  </>;
}
function VideoTable({ videos }: { videos: Video[] }) {
  return videos.length ? <div className="table-wrap"><table><thead><tr><th>Video</th><th>Published</th><th>Format</th><th>Views</th><th>Saves</th><th>Average viewed</th></tr></thead><tbody>
    {[...videos].sort((a, b) => b.date.localeCompare(a.date)).map(video => {
      const snapshot = comparable(video);
      return <tr key={video.id}><td><Link className="quiet-link" to={videoPath + '/' + video.id}>{video.title}</Link></td><td>{showDate(video.date)}</td><td>{video.format}</td><td>{report(snapshot?.views)}</td><td>{report(snapshot?.saves)}</td><td>{report(snapshot?.retention, true)}</td></tr>;
    })}
  </tbody></table></div> : <Empty>No videos tracked yet.</Empty>;
}
function TrackVideo() {
  const { workspace, save, navigate, tell } = useApp();
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [date, setDate] = useState('');
  const [format, setFormat] = useState(formats[0]);
  const [idea, setIdea] = useState('');
  const ideas = [...new Map(workspace.runs.flatMap(run => run.suggestions).map(option => [option.id, option])).values()];
  const persist = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !/^https?:\/\//i.test(url)) return tell('Provide a title and a public HTTP or HTTPS video URL.');
    const at = new Date(date);
    if (+at > Date.now()) return tell('Publication cannot be in the future.');
    const video: Video = { id: crypto.randomUUID(), title: title.trim(), url: new URL(url).href, date: at.toISOString(), format, idea, measurements: [] };
    if (await save(current => {
      if (current.videos.some(item => item.url === video.url)) throw Error('This URL is already tracked.');
      return { ...current, videos: [...current.videos, video] };
    }, 'Video added.')) navigate(videoPath + '/' + video.id);
  };
  return <><Heading title="Track published video" subtitle="Link a publication to your workspace and measure it over time."><Link className="button" to={videoPath}>Back to videos</Link></Heading>
    <Panel title="Video details"><form className="form-grid" onSubmit={persist}>
      <Field label="Video title"><input required maxLength={180} value={title} onChange={e => setTitle(e.target.value)} /></Field>
      <Field label="Public video URL"><input required type="url" value={url} onChange={e => setUrl(e.target.value)} /></Field>
      <Field label="Published at (device time)"><input required type="datetime-local" value={date} onChange={e => setDate(e.target.value)} /></Field>
      <Field label="Format"><select value={format} onChange={e => setFormat(e.target.value)}>{formats.map(item => <option key={item}>{item}</option>)}</select></Field>
      <Field label="Linked recommendation"><select value={idea} onChange={e => setIdea(e.target.value)}><option value="">None</option>{ideas.map(option => <option key={option.id} value={option.id}>{option.title}</option>)}</select></Field>
      <div className="form-actions"><button className="button primary">Save video</button></div>
    </form></Panel></>;
}
function VideoDetails({ video, sample }: { video: Video; sample: boolean }) {
  const { workspace, save, tell } = useApp();
  const [at, setAt] = useState('');
  const [adding, setAdding] = useState(false);
  const zone = workspace.persona.timezone;
  const persist = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const capture = new Date(at);
    if (+capture < Date.parse(video.date) || +capture > Date.now()) return tell('Enter a capture time from publication through the present.');
    const form = new FormData(event.currentTarget);
    const numeric = (key: string) => form.get(key) === '' ? null : Number(form.get(key));
    const measurement: Measurement = { at: capture.toISOString(), views: numeric('views')!, saves: numeric('saves'), reach: numeric('reach'), retention: numeric('retention') };
    if (await save(current => ({ ...current, videos: current.videos.map(item => {
      if (item.id !== video.id) return item;
      if (item.measurements.some(old => old.at === measurement.at)) throw Error('A measurement already exists for that time.');
      return { ...item, measurements: [...item.measurements, measurement].sort((a, b) => a.at.localeCompare(b.at)) };
    }) }), 'Measurement saved.')) setAdding(false);
  };
  return <><Heading title={video.title} subtitle={video.format + ' · ' + showDate(video.date, zone, true)}><Link className="button" to={videoPath}>Back to videos</Link>{!sample && <button type="button" className="button primary" onClick={() => setAdding(!adding)}><Plus size={16} />{adding ? 'Cancel measurement' : 'Add measurement'}</button>}</Heading>
    <Panel title="Publication" subtitle={sample ? 'Sample video' : 'Manually tracked video'}><Readout name="Public source" value={video.url ? <a className="quiet-link" href={video.url} target="_blank" rel="noreferrer">Open published video</a> : 'Unavailable'} />
      {video.idea && <Readout name="Recommendation" value={<Link className="quiet-link" to={'/content/recommendations/' + video.idea}>Open linked brief</Link>} />}
    </Panel>
    {adding && <Panel title="Add manual measurement"><form className="form-grid" onSubmit={persist}>
      <Field label="Captured at (device time)"><input required type="datetime-local" value={at} onChange={e => setAt(e.target.value)} /></Field>
      <Field label="Views"><input required name="views" type="number" min="0" max="1000000000000" /></Field>
      <Field label="Reach"><input name="reach" type="number" min="0" max="1000000000000" /></Field>
      <Field label="Saves"><input name="saves" type="number" min="0" max="1000000000000" /></Field>
      <Field label="Average viewed (%)"><input name="retention" type="number" min="0" max="100" step=".1" /></Field>
      <div className="form-actions"><button className="button primary">Save measurement</button></div>
    </form></Panel>}
    <Panel title="Metric snapshots" subtitle="Source · Manual entry"><div className="table-wrap">{video.measurements.length ? <table><thead><tr><th>Captured</th><th>Post age</th><th>Views</th><th>Reach</th><th>Saves</th><th>Average viewed</th></tr></thead><tbody>{video.measurements.map(item => <tr key={item.at}><td>{showDate(item.at, zone, true)}</td><td>{((Date.parse(item.at) - Date.parse(video.date)) / 3600_000).toFixed(1)} hours</td><td>{report(item.views)}</td><td>{report(item.reach)}</td><td>{report(item.saves)}</td><td>{report(item.retention, true)}</td></tr>)}</tbody></table> : <Empty>No measurements recorded.</Empty>}</div></Panel>
  </>;
}
