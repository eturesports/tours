import { issueCookie, clearCookie, checkPassword, readSession } from '../lib/auth.js';

export default async function handler(req, res) {
  if (req.method === 'DELETE') {
    res.setHeader('Set-Cookie', clearCookie());
    return res.json({ ok: true });
  }

  if (req.method === 'GET') {
    const session = readSession(req, process.env.SESSION_SECRET);
    return res.json({ signedIn: !!session, name: session ? session.name : null });
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  if (!process.env.SESSION_SECRET || !process.env.EDITOR_PASSWORDS) {
    return res.status(503).json({ error: 'Sign-in is not configured yet.' });
  }

  const { name, password } = req.body || {};
  /* Blunts guessing without needing a rate-limit store. */
  await new Promise(r => setTimeout(r, 400));

  if (!checkPassword(name, password)) {
    return res.status(401).json({ error: 'That name and password do not match.' });
  }

  const clean = String(name).trim();
  res.setHeader('Set-Cookie', issueCookie(clean, process.env.SESSION_SECRET));
  return res.json({ ok: true, name: clean });
}
