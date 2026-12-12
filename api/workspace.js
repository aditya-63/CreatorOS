export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') {
    return res.status(200).json({ revision: 0, workspace: {}, storage: 'browser' });
  }
  if (req.method === 'POST') {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const revision = Number.isInteger(body.revision) ? body.revision : 0;
    return res.status(200).json({ revision: revision + 1, storage: 'browser' });
  }
  return res.status(405).json({ error: 'Unknown API route.' });
}
