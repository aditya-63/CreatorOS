export type Article = { title: string; url: string };
export type Signal = { country: string; at: string; url: string; traffic: string; articles: Article[] };
export type Trend = { id: string; title: string; source: string; markets: string[]; items: Signal[]; momentum: number };
export type Feed = { trends: Trend[]; coverage: { country: string; available: boolean }[]; fetchedAt: string };
export type Idea = { id: string; title: string; score: number; rankScore: number; fit: string; refs: Article[]; source: string; hook: string; outline: string[]; reason: string };
export type Run = { id: string; generatedAt: string; model: string; validator: string; candidates: number; suggestions: Idea[] };
export type Persona = { name: string; niche: string; language: string; format: string; audience: string; goal: string; timezone: string };
export type Measurement = { at: string; views: number; reach: number | null; saves: number | null; retention: number | null };
export type Video = { id: string; title: string; url: string; date: string; format: string; idea: string; measurements: Measurement[] };
export type Payment = { id: string; at: string; amount: number; reference: string };
export type Deal = { id: string; brand: string; agency: string; email: string; date: string; days: number; terms: string; net: number; tax: number; currency: string; payments: Payment[]; draft: string };
export type Workspace = { persona: Persona; personaHistory: { at: string; profile: Persona }[]; onboarding?: Persona; feed?: Feed; runs: Run[]; ideaState: Record<string, string>; videos: Video[]; deals: Deal[]; provider: string; model: string; sample: boolean };

export const defaults: Workspace = {
  sample: true, provider: 'ollaya', model: 'largha', runs: [], ideaState: {}, videos: [], deals: [], personaHistory: [],
  persona: { name: 'Pavan Aditya', niche: 'AI & technology', language: 'Telugu', format: 'Storytelling', audience: '', goal: '', timezone: 'Asia/Kolkata' },
};

export const markets: Record<string, string> = { US: 'United States', GB: 'United Kingdom', DE: 'Germany', IN: 'India', JP: 'Japan', BR: 'Brazil', AU: 'Australia', ZA: 'South Africa', AE: 'United Arab Emirates', CA: 'Canada', FR: 'France', KR: 'South Korea' };
export const demoTopics = [
  ['On-device AI goes mainstream', 'YouTube', 98, 9.4, 18, 'GB', 'ఇంటర్నెట్ లేకుండానే మీ ఫోన్‌లో AI పనిచేస్తే ఎలా ఉంటుంది?'],
  ['The next wave of AI agents', 'Release feeds', 93, 9.1, 12, 'IN', 'మీ పని చేసే AI ఏజెంట్ నిజంగా ఏం చేయగలదు?'],
  ['Open models change the playbook', 'YouTube', 88, 8.8, 9, 'US', 'ఓపెన్ మోడల్స్ వల్ల మనకు ఏం ఉపయోగం?'],
  ['AI video tools for solo creators', 'Release feeds', 83, 8.6, 8, 'AE', 'ఒక్కరే ఉన్నా మంచి వీడియో ఎలా తీయాలి?'],
  ['The rise of AI search', 'YouTube', 77, 8.4, 7, 'JP', 'AI సెర్చ్ ఇప్పుడు ఎలా మారుతోంది?'],
  ['Small models, big results', 'Release feeds', 74, 8.2, 6, 'ZA', 'చిన్న AI మోడల్స్ ఎంత పని చేయగలవు?'],
  ['Privacy-first AI workflows', 'YouTube', 70, 7.9, 5, 'DE', 'మీ డేటాను కాపాడుతూ AI ఉపయోగించడం ఎలా?'],
  ['AI captioning in regional languages', 'Release feeds', 68, 7.5, 5, 'IN', 'తెలుగులో ఆటోమేటిక్ క్యాప్షన్లు ఎలా వస్తాయి?'],
  ['Mobile editing for short-form video', 'YouTube', 62, 7.1, 4, 'AU', 'ఫోన్‌లోనే షార్ట్ వీడియో ఎలా ఎడిట్ చేయాలి?'],
  ['Creators test synthetic voice', 'Release feeds', 59, 6.8, 4, 'BR', 'కృత్రిమ వాయిస్ ఎలా పనిచేస్తుంది?'],
] as const;

export const sampleTrends: Trend[] = demoTopics.map(([title, source, momentum, , count, country], i) => ({
  id: 'sample-' + i, title, source, momentum, markets: [country],
  items: Array.from({ length: count }, () => ({ country, at: '2026-12-10T10:00:00Z', url: '', traffic: '', articles: [] })),
}));
export const demoRun: Run = {
  id: 'sample', generatedAt: '2026-12-11T04:30:00Z', model: 'Sample ranker', validator: 'Sample validator', candidates: 10,
  suggestions: demoTopics.map(([title, source, rankScore, score, count, , hook], i) => ({
    id: 'sample-' + i, title, source, score, rankScore, fit: 'High', refs: [], hook,
    reason: count + ' illustrative references in the sample workspace.',
    outline: ['Start with an example viewers recognize.', 'Show a practical comparison and describe the trade-offs.', 'End with a takeaway viewers can try.'],
  })),
};
export const demoDeals: Deal[] = [
  { id: 'sample-cloudrail', brand: 'CloudRail', agency: 'Northstar Media', email: '', date: '2026-11-07', days: 30, terms: 'Invoice date', net: 2000000, tax: 18, currency: 'INR', payments: [], draft: 'Hi Northstar Media, could you confirm the expected payment date for the outstanding CloudRail invoice?' },
  { id: 'sample-pixelmint', brand: 'PixelMint', agency: 'Ripple Creative', email: '', date: '2026-11-25', days: 30, terms: 'Invoice date', net: 4000000, tax: 18, currency: 'INR', payments: [{ id: 'demo-payment', at: '2026-12-05', amount: 2360000, reference: 'Sample receipt' }], draft: '' },
  { id: 'sample-nova', brand: 'Nova Labs', agency: 'Studio Nine', email: '', date: '2026-12-05', days: 30, terms: 'Delivery date', net: 3000000, tax: 18, currency: 'INR', payments: [], draft: '' },
];
export const demoVideos: Video[] = [
  { id: 'sample-video-1', title: 'I ran AI on my phone', date: '2026-12-06', format: 'Explainer', views: 149500, reach: 123100, saves: 4560, retention: 78 },
  { id: 'sample-video-2', title: 'AI agents in 60 seconds', date: '2026-12-03', format: 'Tutorial', views: 135100, reach: 119000, saves: 2640, retention: 72 },
  { id: 'sample-video-3', title: 'Three open models to try', date: '2026-11-27', format: 'Listicle', views: 97400, reach: 70800, saves: 1870, retention: 61 },
].map(({ views, reach, saves, retention, ...video }) => ({ ...video, url: '', idea: '', measurements: [{ at: new Date(Date.parse(video.date) + 72 * 3600_000).toISOString(), views, reach, saves, retention }] }));
export const isoDay = (timezone = 'Asia/Kolkata', date = new Date()) => new Intl.DateTimeFormat('en-CA', { dateStyle: 'short', timeZone: timezone }).format(date);
export const showDate = (value: string, timezone = 'Asia/Kolkata', time = false) => new Intl.DateTimeFormat('en-GB', time ? { dateStyle: 'medium', timeStyle: 'short', timeZone: timezone } :
  { dateStyle: 'medium', timeZone: value.length === 10 ? 'UTC' : timezone }).format(new Date(value));
export const compact = (number: number) => Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(number);
export const money = (number: number, currency = 'INR') => Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(number / 100);
export const gross = (deal: Deal) => deal.net + Math.round(deal.net * deal.tax / 100);
export const received = (deal: Deal) => deal.payments.reduce((sum, payment) => sum + payment.amount, 0);
export const balance = (deal: Deal) => gross(deal) - received(deal);
export const due = (deal: Deal) => new Date(Date.parse(deal.date) + deal.days * 86400_000).toISOString().slice(0, 10);
export const status = (deal: Deal, today: string) => !balance(deal) ? 'Paid' : due(deal) < today ? 'Overdue' : received(deal) ? 'Partial' : 'Scheduled';
export const comparable = (video: Video) => video.measurements.filter(item => Math.abs(Date.parse(item.at) - Date.parse(video.date) - 72 * 3600_000) <= 3 * 3600_000)
  .sort((a, b) => Math.abs(Date.parse(a.at) - Date.parse(video.date) - 72 * 3600_000) - Math.abs(Date.parse(b.at) - Date.parse(video.date) - 72 * 3600_000))[0];
