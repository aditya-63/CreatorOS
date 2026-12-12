import { createHash, randomUUID } from 'node:crypto';
import { XMLParser } from 'fast-xml-parser';

export const regions = ['US', 'GB', 'DE', 'IN', 'JP', 'BR', 'AU', 'ZA', 'AE', 'CA', 'FR', 'KR'];
const parser = new XMLParser({
  processEntities: false,
  parseTagValue: false,
  isArray: name => ['item', 'ht:news_item'].includes(name),
});
const windowMs = 144 * 3600_000;
const matches = (topic, keyword) => !keyword || topic.toLowerCase().includes(keyword.toLowerCase());
const words = value => String(value || '').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
const urlOrEmpty = value => {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
};

export const failure = (status, message) => Object.assign(new Error(message), { status });

export async function collect() {
  const results = await Promise.allSettled(regions.map(async country => {
    const url = 'https://trends.google.com/trending/rss?geo=' + country;
    const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(9000) });
    if (!response.ok) throw Error('Feed unavailable');
    const channel = parser.parse(await response.text()).rss?.channel;
    if (!channel) throw Error('Unexpected RSS response');
    return (channel.item || []).flatMap(item => {
      const at = new Date(item.pubDate);
      const title = String(item.title || '').trim().slice(0, 250);
      if (!title || !Number.isFinite(+at) || +at < Date.now() - windowMs || +at > Date.now() + 300_000) return [];
      return [{
        title,
        country,
        at: at.toISOString(),
        url,
        traffic: String(item['ht:approx_traffic'] || ''),
        articles: (item['ht:news_item'] || []).flatMap(article => {
          const articleUrl = urlOrEmpty(article['ht:news_item_url']);
          return articleUrl ? [{ title: String(article['ht:news_item_title'] || 'Related article'), url: articleUrl }] : [];
        }).slice(0, 3),
      }];
    });
  }));
  const coverage = results.map((result, i) => ({ country: regions[i], available: result.status === 'fulfilled' }));
  if (!coverage.some(result => result.available)) {
    throw failure(502, 'Google Trends could not be reached. Check your network and try again.');
  }
  const groups = new Map();
  for (const result of results) {
    for (const item of result.status === 'fulfilled' ? result.value : []) {
      const key = item.title.normalize('NFKC').toLowerCase();
      const items = groups.get(key) || [];
      items.push(item);
      groups.set(key, items);
    }
  }
  const trends = [...groups].map(([key, items]) => {
    const hours = Math.max(0, (Date.now() - Math.max(...items.map(item => Date.parse(item.at)))) / 3600_000);
    const markets = [...new Set(items.map(item => item.country))];
    return {
      id: createHash('sha256').update(key).digest('hex').slice(0, 16),
      title: items[0].title,
      source: 'Google Trends',
      markets,
      items,
      momentum: Math.min(100, Math.round(26 + markets.length * 8 + 56 * Math.exp(-hours / 26))),
    };
  }).sort((a, b) => b.momentum - a.momentum);
  return { trends, coverage, fetchedAt: new Date().toISOString() };
}

let pendingFeed;
let latestFeed;
export async function getFeed() {
  if (latestFeed && Date.now() - Date.parse(latestFeed.fetchedAt) < 180_000) return latestFeed;
  pendingFeed ??= collect().then(feed => (latestFeed = feed)).finally(() => { pendingFeed = null; });
  return pendingFeed;
}

const ollaya = process.env.OLLAYA_URL || 'http://127.0.0.1:11435';
async function decide(model, state, instructions, criteria) {
  const response = await fetch(ollaya + '/api/decide', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(process.env.OLLAYA_API_KEY ? { Authorization: 'Bearer ' + process.env.OLLAYA_API_KEY } : {}),
    },
    body: JSON.stringify({ model, state, questions: { rating: { type: 'choice', instructions, criteria } } }),
    signal: AbortSignal.timeout(45000),
  }).catch(() => { throw failure(503, 'Ollaya could not be reached. Start the local daemon or switch to Local scoring rubric.'); });
  if (!response.ok) throw failure(502, 'Ollaya returned HTTP ' + response.status + '. Check the selected model and Ollaya logs.');
  const result = await response.json();
  const rating = result.answers?.rating?.choice;
  if (result.state_truncated || !Object.hasOwn(criteria, rating)) throw failure(502, 'Ollaya did not return a complete decision.');
  return rating;
}

export async function recommend(body, workspace) {
  const { feed, persona } = workspace;
  const eligible = (feed?.trends || []).filter(trend => trend.items.some(item => Date.parse(item.at) >= Date.now() - windowMs));
  const keyword = typeof body.keyword === 'string' ? body.keyword.trim().slice(0, 200) : '';
  const terms = (keyword || '').split(',').map(term => term.trim()).filter(Boolean);
  const niche = new Set(words(persona?.niche).filter(word => word.length > 1));
  const fitsNiche = trend => words(trend.title).some(word => niche.has(word));
  const candidates = eligible
    .filter(trend => !terms.length || terms.some(term => matches(trend.title, term)))
    .sort((a, b) => Number(fitsNiche(b)) - Number(fitsNiche(a)) || b.momentum - a.momentum)
    .slice(0, 10);
  const model = body.provider === 'ollaya' ? body.model : body.provider === 'jev' ? process.env.JEV_MODEL : '';
  if (body.provider === 'jev' && !model) throw failure(400, 'Set JEV_MODEL to an installed Ollaya model tag and restart CreatorOS.');
  if (body.provider === 'ollaya' && typeof model !== 'string') throw failure(400, 'Enter an installed Ollaya model tag.');
  if (model && !/^[\w./:-]{1,100}$/.test(model)) throw failure(400, 'Invalid model tag.');
  const suggestions = [];
  for (const trend of candidates) {
    const items = trend.items.filter(item => Date.parse(item.at) >= Date.now() - windowMs);
    const refs = [...new Map(items.flatMap(item => item.articles).map(article => [article.url, article])).values()];
    const title = trend.title.slice(0, 90);
    const marketCount = new Set(items.map(item => item.country)).size;
    const evidence = 'Search topic: ' + title + '. Markets: ' + marketCount + '. Reference count: ' + refs.length +
      '. Sample headlines: ' + refs.slice(0, 2).map(article => article.title.slice(0, 62)).join(' / ');
    const fit = model
      ? await decide(
          model,
          'Niche: ' + String(persona?.niche || '').slice(0, 70) + '. Audience: ' + String(persona?.audience || '').slice(0, 65) + '. ' + evidence,
          'How suitable is this search topic for an evidence-led video for this creator?',
          { low: 'Poor fit or weak angle', medium: 'A plausible angle for this audience', high: 'A strong and timely fit' },
        )
      : fitsNiche(trend) ? 'high' : 'medium';
    const independentModel = process.env.OLLAYA_VALIDATOR_MODEL;
    const check = independentModel && refs.length
      ? await decide(
          independentModel,
          evidence,
          'Do the named references support the search topic and offer enough corroboration for a factual explainer?',
          { reject: 'Insufficient corroboration', pass: 'Relevant corroboration', strong: 'Multiple clearly relevant references' },
        )
      : null;
    const score = refs.length === 0 ? 0 : check ? ({ reject: 3, pass: 7, strong: 9 })[check] : Math.min(9, 5 + Math.min(refs.length, 3) + Math.min(1, trend.markets.length - 1));
    if (score <= 5 || fit === 'low') continue;
    const telugu = /telugu|తెలుగు/i.test(persona?.language || '');
    suggestions.push({
      id: trend.id,
      title: trend.title,
      score,
      rankScore: Math.round(trend.momentum * 0.55 + ({ high: 45, medium: 30 })[fit]),
      fit,
      refs,
      source: trend.source,
      hook: telugu ? '“' + trend.title + '” గురించి ఇప్పుడు ఎందుకు చర్చ జరుగుతోంది?' : 'Why is everyone searching for “' + trend.title + '” right now?',
      outline: telugu
        ? ['ఈ అంశం ఎందుకు చర్చలో ఉందో పరిచయం చేయండి.', 'ఆధారాలతో తెలిసిన విషయాలను వివరించండి.', 'ప్రేక్షకులకు ఉపయోగపడే విషయంతో ముగించండి.']
        : ['Open with the question behind the search spike.', 'Explain what the linked reporting supports and flag open questions.', 'Close with a practical takeaway for your audience.'],
      reason: 'Observed in ' + marketCount + ' market(s), with ' + refs.length + ' distinct linked reference(s).',
    });
  }
  return {
    id: randomUUID(),
    generatedAt: new Date().toISOString(),
    model: model || 'Local rubric',
    validator: process.env.OLLAYA_VALIDATOR_MODEL || 'Evidence rubric',
    candidates: candidates.length,
    suggestions: suggestions.sort((a, b) => b.rankScore - a.rankScore),
  };
}
