import { list, put, del } from '@vercel/blob';
import { requireEditor, SLUG_RE, PREFIX } from '../lib/auth.js';

const MAX_BYTES = 400 * 1024;   /* a config with an inlined crest is ~10KB */

/* Saving publishes straight away: the catalogue reads the same blob, so the
   address is live as soon as this returns. */
export default async function handler(req, res) {
  if (!requireEditor(req, res)) return;

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(503).json({ error: 'The Blob store is not connected to this project yet.' });
  }

  try {
    if (req.method === 'GET') return await listAll(res);
    if (req.method === 'POST') return await save(req, res);
    if (req.method === 'DELETE') return await remove(req, res);
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('proposals failed', err);
    return res.status(500).json({ error: 'Something went wrong saving that.' });
  }
}

async function listAll(res) {
  const { blobs } = await list({ prefix: PREFIX, limit: 200 });
  const items = await Promise.all(blobs.map(async b => {
    const slug = b.pathname.slice(PREFIX.length).replace(/\.json$/, '');
    /* The listing has no bodies, so the team name costs one fetch each. A
       sales team has tens of these, not thousands. */
    let team = slug;
    try {
      const r = await fetch(b.url, { cache: 'no-store' });
      if (r.ok) team = (await r.json()).team || slug;
    } catch { /* fall back to the slug */ }
    return { slug, team, updatedAt: b.uploadedAt, size: b.size };
  }));
  items.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  return res.json({ items });
}

async function save(req, res) {
  const { slug, config } = req.body || {};
  const clean = String(slug || '').toLowerCase();

  if (!SLUG_RE.test(clean)) {
    return res.status(400).json({ error: 'The address must be lowercase letters, numbers and hyphens.' });
  }
  if (!config || !String(config.team || '').trim()) {
    return res.status(400).json({ error: 'A proposal needs a team name.' });
  }

  const body = JSON.stringify(config, null, 2) + '\n';
  if (Buffer.byteLength(body) > MAX_BYTES) {
    return res.status(413).json({ error: 'That proposal is too large. Try a smaller crest.' });
  }

  const blob = await put(`${PREFIX}${clean}.json`, body, {
    access: 'public',
    contentType: 'application/json; charset=utf-8',
    addRandomSuffix: false,      /* the pathname is the address, so it must be stable */
    allowOverwrite: true,
    cacheControlMaxAge: 60,
  });
  return res.json({ ok: true, slug: clean, url: blob.url });
}

async function remove(req, res) {
  const clean = String(req.query.slug || '').toLowerCase();
  if (!SLUG_RE.test(clean)) return res.status(400).json({ error: 'Bad address' });

  const { blobs } = await list({ prefix: `${PREFIX}${clean}.json`, limit: 1 });
  const hit = blobs.find(b => b.pathname === `${PREFIX}${clean}.json`);
  if (!hit) return res.status(404).json({ error: 'There is no proposal at that address.' });

  await del(hit.url);
  return res.json({ ok: true });
}
