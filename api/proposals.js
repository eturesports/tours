import { list, put, del } from '@vercel/blob';
import { requireEditor, SLUG_RE, PREFIX } from '../lib/auth.js';

const MAX_BYTES = 400 * 1024;   /* a config with an inlined crest is ~10KB */
/* A proposal's own cover photograph. It is kept out of the config, which travels
   whole inside an instant link, and stored as a real image like the
   catalogue's; only its address goes in the record. */
const COVERS = `${PREFIX}covers/`;
const MAX_COVER_BYTES = 2 * 1024 * 1024;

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
  const items = await Promise.all(blobs.filter(b => b.pathname.endsWith('.json')).map(async b => {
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

  /* A new cover arrives beside the config, not inside it. */
  const { coverUpload, ...stored } = config;
  if (coverUpload) {
    const url = await storeCover(clean, coverUpload);
    if (!url) return res.status(400).json({ error: 'That cover could not be read as an image.' });
    stored.cover = { ...(stored.cover || {}), image: url };
  }
  const before = await storedCover(clean);
  const body = JSON.stringify(stored, null, 2) + '\n';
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

  /* Only once the record no longer points at it: a cover dropped before a save
     that then failed would leave the proposal naming a photograph that is gone.
     Losing the file costs nothing; failing the save over it would cost the edit. */
  const after = stored.cover && stored.cover.image;
  if (before && before !== after) {
    await del(before).catch(err => console.error('old cover not removed', err));
  }
  return res.json({ ok: true, slug: clean, url: blob.url, cover: after || null });
}

async function remove(req, res) {
  const clean = String(req.query.slug || '').toLowerCase();
  if (!SLUG_RE.test(clean)) return res.status(400).json({ error: 'Bad address' });

  const { blobs } = await list({ prefix: `${PREFIX}${clean}.json`, limit: 1 });
  const hit = blobs.find(b => b.pathname === `${PREFIX}${clean}.json`);
  if (!hit) return res.status(404).json({ error: 'There is no proposal at that address.' });

  /* The cover goes with the proposal: once the address stops working there is
     nothing left that could show the photograph. */
  const cover = await storedCover(clean);
  await del(hit.url);
  if (cover) await del(cover).catch(err => console.error('cover not removed', err));
  return res.json({ ok: true });
}

/* The address of the cover the stored proposal currently points at, if any. */
async function storedCover(slug) {
  try {
    const { blobs } = await list({ prefix: `${PREFIX}${slug}.json`, limit: 1 });
    const hit = blobs.find(b => b.pathname === `${PREFIX}${slug}.json`);
    if (!hit) return null;
    const r = await fetch(hit.url, { cache: 'no-store' });
    if (!r.ok) return null;
    const cfg = await r.json();
    const url = cfg && cfg.cover && cfg.cover.image;
    /* Only ours: a config can name any address, and we delete what we name. */
    return typeof url === 'string' && url.includes(`/${COVERS}`) ? url : null;
  } catch {
    return null;
  }
}

async function storeCover(slug, dataUrl) {
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl));
  if (!m) return null;
  const bytes = Buffer.from(m[2], 'base64');
  if (!bytes.length || bytes.length > MAX_COVER_BYTES) return null;

  const ext = m[1] === 'jpeg' ? 'jpg' : m[1];
  /* The name carries the moment it was uploaded, so a replacement never
     collides with a copy a browser is still holding in its cache. */
  const blob = await put(`${COVERS}${slug}-${Date.now().toString(36)}.${ext}`, bytes, {
    access: 'public',
    contentType: `image/${m[1]}`,
    addRandomSuffix: false,
    cacheControlMaxAge: 60 * 60 * 24 * 365,
  });
  return blob.url;
}
