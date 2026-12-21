import { list } from '@vercel/blob';
import { SLUG_RE, PREFIX } from '../lib/auth.js';

/* Public read, used by the catalogue itself. Returns 404 when there is no
   stored proposal so index.html can fall back to the file in the repo. */
export default async function handler(req, res) {
  const slug = String(req.query.slug || '').toLowerCase();
  if (!SLUG_RE.test(slug)) return res.status(400).json({ error: 'Bad slug' });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(404).json({ error: 'No store' });

  try {
    const { blobs } = await list({ prefix: `${PREFIX}${slug}.json`, limit: 1 });
    const hit = blobs.find(b => b.pathname === `${PREFIX}${slug}.json`);
    if (!hit) return res.status(404).json({ error: 'Not found' });

    const upstream = await fetch(hit.url, { cache: 'no-store' });
    if (!upstream.ok) return res.status(404).json({ error: 'Not found' });

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    return res.send(await upstream.text());
  } catch (err) {
    console.error('proposal read failed', err);
    return res.status(404).json({ error: 'Not found' });
  }
}
