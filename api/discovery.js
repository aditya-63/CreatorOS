import { getFeed } from '../lib/creatoros.mjs';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Unknown API route.' });
  }
  try {
    const feed = await getFeed();
    return res.status(200).json(feed);
  } catch (error) {
    return res.status(error.status || 500).json({
      error: error.status ? error.message : 'The requested operation could not be completed.',
    });
  }
}
