import { createHmac, timingSafeEqual } from 'node:crypto';
import { exchange, readIdToken, redirectUri, isEmailAllowed } from '../../lib/google.js';
import { issueCookie } from '../../lib/auth.js';

const deny = (res, why) =>
  res.status(403).send(`${why}\n\nGo back to /builder.html to try again.`);

/* Step two: Google sends the browser back here with a code. */
export default async function handler(req, res) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const secret = process.env.SESSION_SECRET;
  if (!clientId || !clientSecret || !secret) {
    return res.status(503).send('Google sign-in is not configured for this project yet.');
  }
  if (req.query.error) return deny(res, `Google reported: ${req.query.error}`);

  /* Recover what we parked, and prove it is ours. */
  const jar = (req.headers.cookie || '').split(';').map(s => s.trim());
  const raw = jar.find(c => c.startsWith('eture_oauth='));
  if (!raw) return deny(res, 'That sign-in attempt expired. Start again.');

  const token = raw.slice('eture_oauth='.length);
  const cut = token.lastIndexOf('.');
  const payload = token.slice(0, cut);
  const got = Buffer.from(token.slice(cut + 1), 'utf8');
  const want = Buffer.from(createHmac('sha256', secret).update(payload).digest('base64url'), 'utf8');
  if (got.length !== want.length || !timingSafeEqual(got, want)) {
    return deny(res, 'That sign-in attempt could not be verified.');
  }

  let parked;
  try { parked = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')); }
  catch { return deny(res, 'That sign-in attempt was malformed.'); }

  if (!req.query.state || req.query.state !== parked.state) {
    return deny(res, 'That sign-in attempt did not match. Start again.');
  }

  try {
    const grant = await exchange({
      code: String(req.query.code || ''),
      clientId, clientSecret,
      redirect: redirectUri(req),
      verifier: parked.verifier,
    });
    const claims = readIdToken(grant.id_token, { clientId, nonce: parked.nonce });

    if (!isEmailAllowed(claims.email)) {
      return deny(res, `${claims.email} is not an ETURE address, so it cannot edit proposals.`);
    }

    res.setHeader('Set-Cookie', [
      issueCookie(claims.name || claims.email, secret),
      'eture_oauth=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0',
    ]);
    res.writeHead(302, { Location: '/builder.html' });
    return res.end();
  } catch (err) {
    console.error('google sign-in failed', err);
    return deny(res, 'Google sign-in failed. Start again.');
  }
}
