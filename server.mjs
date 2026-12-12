import { createServer } from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import { join, extname, resolve, sep } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { failure, getFeed, recommend } from './lib/creatoros.mjs';

const dev = process.argv.includes('--dev');
const port = Number(process.env.PORT || 4173);
const vite = dev ? await (await import('vite')).createServer({
  server: { middlewareMode: true, hmr: false }, appType: 'spa',
}) : null;
const directory = resolve(process.env.CREATOROS_DATA_DIR || '.data');
await mkdir(directory, { recursive: true });
const db = new DatabaseSync(join(directory, 'workspace.sqlite'));
db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS workspace (id INTEGER PRIMARY KEY, revision INTEGER NOT NULL, body TEXT NOT NULL)');
db.prepare('INSERT OR IGNORE INTO workspace VALUES (1, 0, ?)').run('{}');
const getState = db.prepare('SELECT revision, body FROM workspace WHERE id=1');
const updateState = db.prepare('UPDATE workspace SET body=?, revision=revision+1 WHERE id=1 AND revision=?');

async function readBody(req) {
  let payload = '';
  for await (const chunk of req) {
    payload += chunk;
    if (Buffer.byteLength(payload) > 8_000_000) throw failure(413, 'Workspace payload is too large.');
  }
  try { return JSON.parse(payload); } catch { throw failure(400, 'Invalid JSON payload.'); }
}

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.geojson': 'application/geo+json' };
createServer(async (req, res) => {
  try {
    const requestUrl = new URL(req.url, 'http://localhost');
    const path = requestUrl.pathname;
    if (path.startsWith('/api/')) {
      if (!['127.0.0.1:' + port, 'localhost:' + port].includes(req.headers.host)) return send(res, 403, { error: 'Use the local CreatorOS address.' });
      if (req.headers.origin && !['http://127.0.0.1:' + port, 'http://localhost:' + port].includes(req.headers.origin)) return send(res, 403, { error: 'Cross-origin workspace access is disabled.' });
      if (req.method === 'GET' && path === '/api/health') return send(res, 200, { status: 'ok' });
      if (req.method === 'GET' && path === '/api/workspace') {
        const row = getState.get();
        return send(res, 200, { revision: row.revision, workspace: JSON.parse(row.body) });
      }
      if (req.method !== 'POST') return send(res, 404, { error: 'Unknown API route.' });
      if (req.headers['content-type']?.split(';')[0] !== 'application/json') return send(res, 415, { error: 'Use application/json.' });
      if (path === '/api/discovery') return send(res, 200, await getFeed());
      if (path === '/api/recommendations') return send(res, 200, await recommend(await readBody(req), JSON.parse(getState.get().body)));
      if (path === '/api/workspace') {
        const { workspace, revision } = await readBody(req);
        if (!workspace || typeof workspace !== 'object' || Array.isArray(workspace) || !Number.isInteger(revision)) throw failure(400, 'Invalid workspace.');
        if (!updateState.run(JSON.stringify(workspace), revision).changes) throw failure(409, 'This workspace changed in another tab. Reload to get the latest version.');
        return send(res, 200, { revision: revision + 1 });
      }
      return send(res, 404, { error: 'Unknown API route.' });
    }
    if (vite) return vite.middlewares(req, res, () => send(res, 404, { error: 'Page unavailable.' }));
    const root = resolve('dist');
    const decoded = decodeURIComponent(path);
    const file = extname(decoded) ? resolve(root, '.' + decoded) : join(root, 'index.html');
    if (!file.startsWith(root + sep)) return send(res, 403, { error: 'Invalid path.' });
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch (error) {
    if (!error.status && error.code !== 'ENOENT') console.error(error);
    send(res, error.status || (error.code === 'ENOENT' ? 404 : 500), { error: error.status ? error.message : 'The requested operation could not be completed.' });
  }
}).listen(port, '127.0.0.1', () => console.log('CreatorOS available at http://127.0.0.1:' + port));
