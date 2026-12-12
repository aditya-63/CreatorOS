import { recommend } from '../lib/creatoros.mjs';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Unknown API route.' });
  }
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const effectiveBody = !process.env.OLLAYA_URL && body.provider === 'ollaya'
      ? { ...body, provider: 'rubric' }
      : body;
    const workspace = {
      feed: body.feed || null,
      persona: body.persona || {},
    };
    const result = await recommend(effectiveBody, workspace);
    return res.status(200).json(result);
  } catch (error) {
    return res.status(error.status || 500).json({
      error: error.status ? error.message : 'The requested operation could not be completed.',
    });
  }
}
