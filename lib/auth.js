import { createHmac, timingSafeEqual } from 'node:crypto';

/* A handful of trusted editors sign in with a name and a password held in
   EDITOR_PASSWORDS, and carry a signed cookie afterwards. No accounts, no
   database — proportionate for an internal tool with five people. */

const COOKIE = 'eture_session';
const MAX_AGE = 60 * 60 * 12;          /* a working day */

const sign = (payload, secret) =>
  createHmac('sha256', secret).update(payload).digest('base64url');

/* timingSafeEqual throws on a length mismatch, so compare lengths first. That
   leaks the length of the secret, which is not worth defending here. */
function sameString(a, b) {
  const x = Buffer.from(String(a), 'utf8');
  const y = Buffer.from(String(b), 'utf8');
  return x.length === y.length && timingSafeEqual(x, y);
}

export function issueCookie(name, secret) {
  const payload = `${Buffer.from(name, 'utf8').toString('base64url')}.${Date.now() + MAX_AGE * 1000}`;
  return `${COOKIE}=${payload}.${sign(payload, secret)}` +
         `; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${MAX_AGE}`;
}

export const clearCookie = () =>
  `${COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;

export function readSession(req, secret) {
  if (!secret) return null;
  const jar = (req.headers.cookie || '').split(';').map(s => s.trim());
  const raw = jar.find(c => c.startsWith(`${COOKIE}=`));
  if (!raw) return null;

  const token = raw.slice(COOKIE.length + 1);
  const cut = token.lastIndexOf('.');
  if (cut < 0) return null;

  const payload = token.slice(0, cut);
  if (!sameString(token.slice(cut + 1), sign(payload, secret))) return null;

  const [name64, expires] = payload.split('.');
  if (!expires || Number(expires) < Date.now()) return null;
  return { name: Buffer.from(name64, 'base64url').toString('utf8') };
}

/* EDITOR_PASSWORDS holds "ivan:first-secret,carlos:second-secret". A password
   may itself contain ":" — only the first one separates the two fields. */
export function checkPassword(name, password) {
  const wanted = String(name || '').trim().toLowerCase();
  if (!wanted) return false;

  for (const entry of (process.env.EDITOR_PASSWORDS || '').split(',')) {
    const cut = entry.indexOf(':');
    if (cut < 0) continue;
    if (entry.slice(0, cut).trim().toLowerCase() !== wanted) continue;
    return sameString(entry.slice(cut + 1), password || '');
  }
  return false;
}

export function requireEditor(req, res) {
  const session = readSession(req, process.env.SESSION_SECRET);
  if (!session) {
    res.status(401).json({ error: 'Not signed in' });
    return null;
  }
  return session;
}

export const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,39}$/;
export const PREFIX = 'proposals/';
