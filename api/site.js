import { list, put, del } from '@vercel/blob';
import { requireEditor } from '../lib/auth.js';

/* The cover photograph and the contact block belong to ETURE, not to any one
   client, so they live apart from the proposals: one record, read by every
   address the catalogue answers on and written only from the panel. */
const PATH = 'site/settings.json';
const COVER_DIR = 'site/';
const MAX_COVER_BYTES = 2 * 1024 * 1024;

/* A save replaces the whole record: the panel always sends back every field it
   loaded, so a field it leaves out is one the editor cleared. Every field is a
   short line of text in the deck, so each is capped on the way in — cut rather
   than refused, since the editor is trusted and the cap is only there to keep
   one paste from filling a slide. */
const SHAPE = {
  cover:   { image:600, kick:120, title:60, accent:60, lead:420, sig:80 },
  contact: { lead:420, general:120, tours:120, phone:40, offices:120, formUrl:300 },
};

export default async function handler(req, res) {
  if (req.method === 'GET') return await read(res);

  if (!requireEditor(req, res)) return;
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(503).json({ error: 'The Blob store is not connected to this project yet.' });
  }

  try {
    if (req.method === 'POST' || req.method === 'PUT') return await save(req, res);
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('site settings failed', err);
    return res.status(500).json({ error: 'Something went wrong saving that.' });
  }
}

/* Read is public and uncached: the deck asks for it on every visit, and an
   edit has to be on the client's screen the moment it is saved. */
async function read(res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!process.env.BLOB_READ_WRITE_TOKEN) return res.json({});
  try {
    const hit = await find();
    if (!hit) return res.json({});
    const upstream = await fetch(hit.url, { cache: 'no-store' });
    if (!upstream.ok) return res.json({});
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.send(await upstream.text());
  } catch (err) {
    /* The catalogue has its own copy of all of this in the markup, so a failure
       here costs the edits, not the page. */
    console.error('site settings read failed', err);
    return res.json({});
  }
}

async function find() {
  const { blobs } = await list({ prefix: PATH, limit: 1 });
  return blobs.find(b => b.pathname === PATH) || null;
}

async function save(req, res) {
  const sent = req.body || {};
  const current = await currentSettings();
  const next = {};

  for (const [group, fields] of Object.entries(SHAPE)) {
    const from = sent[group];
    if (!from || typeof from !== 'object') continue;
    const out = {};
    for (const [key, cap] of Object.entries(fields)) {
      if (!(key in from)) continue;
      const v = String(from[key] == null ? '' : from[key]).trim().slice(0, cap);
      if (v) out[key] = v;
    }
    if (Object.keys(out).length) next[group] = out;
  }

  /* A new cover arrives as a data URL from the panel's canvas. It is stored as
     a real image, so the deck downloads a JPEG rather than a third again as
     much base64 on every visit, and only its address is kept here. */
  const raw = sent.coverUpload;
  if (raw) {
    const url = await storeCover(raw);
    if (!url) return res.status(400).json({ error: 'That cover could not be read as an image.' });
    next.cover = { ...(next.cover || {}), image: url };
  }

  const before = current.cover && current.cover.image;
  const body = JSON.stringify(next, null, 2) + '\n';
  await put(PATH, body, {
    access: 'public',
    contentType: 'application/json; charset=utf-8',
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 60,
  });

  /* The replaced cover is ours and nothing points at it any more. Losing it
     costs nothing; failing the save over it would cost the edit. */
  if (before && before !== (next.cover && next.cover.image) && before.includes(`/${COVER_DIR}`)) {
    await del(before).catch(err => console.error('old cover not removed', err));
  }

  return res.json({ ok: true, settings: next });
}

async function currentSettings() {
  try {
    const hit = await find();
    if (!hit) return {};
    const r = await fetch(hit.url, { cache: 'no-store' });
    return r.ok ? await r.json() : {};
  } catch {
    return {};
  }
}

async function storeCover(dataUrl) {
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl));
  if (!m) return null;
  const bytes = Buffer.from(m[2], 'base64');
  if (!bytes.length || bytes.length > MAX_COVER_BYTES) return null;

  const ext = m[1] === 'jpeg' ? 'jpg' : m[1];
  /* The name carries the moment it was uploaded, so a replacement never
     collides with a copy a browser is still holding in its cache. */
  const blob = await put(`${COVER_DIR}cover-${Date.now().toString(36)}.${ext}`, bytes, {
    access: 'public',
    contentType: `image/${m[1]}`,
    addRandomSuffix: false,
    cacheControlMaxAge: 60 * 60 * 24 * 365,
  });
  return blob.url;
}
