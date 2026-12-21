import { createHash, randomBytes } from 'node:crypto';

/* Sign-in with the company Google account. The @eturesports.com domain is the
   allowlist, so there are no accounts to create and no passwords to keep —
   which is why this needs no database. */

const AUTHORIZE = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN = 'https://oauth2.googleapis.com/token';

export const b64url = buf => Buffer.from(buf).toString('base64url');

export function redirectUri(req) {
  if (process.env.OAUTH_REDIRECT_URI) return process.env.OAUTH_REDIRECT_URI;
  const proto = req.headers['x-forwarded-proto'] || 'https';
  return `${proto}://${req.headers.host}/api/auth/callback`;
}

export function startUrl({ clientId, redirect, state, nonce, verifier }) {
  const challenge = b64url(createHash('sha256').update(verifier).digest());
  const q = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirect,
    response_type: 'code',
    scope: 'openid email profile',
    state, nonce,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    /* Nudges Google to the work account and keeps consumer gmail out. It is a
       hint, not a guarantee, so the claims are checked again below. */
    hd: (process.env.ALLOWED_EMAIL_DOMAINS || 'eturesports.com').split(',')[0].trim(),
    prompt: 'select_account',
  });
  return `${AUTHORIZE}?${q}`;
}

export const freshSecret = () => b64url(randomBytes(24));

export async function exchange({ code, clientId, clientSecret, redirect, verifier }) {
  const r = await fetch(TOKEN, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code, client_id: clientId, client_secret: clientSecret,
      redirect_uri: redirect, grant_type: 'authorization_code',
      code_verifier: verifier,
    }),
  });
  if (!r.ok) throw new Error(`Google refused the code exchange (${r.status})`);
  return r.json();
}

/* The id_token arrives straight from Google's token endpoint over TLS, which
   Google documents as the case where the signature need not be re-verified.
   The claims still have to be checked, and are. */
export function readIdToken(idToken, { clientId, nonce }) {
  const parts = String(idToken || '').split('.');
  if (parts.length !== 3) throw new Error('Malformed id_token');

  const claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  const issuers = ['accounts.google.com', 'https://accounts.google.com'];

  if (!issuers.includes(claims.iss)) throw new Error('Unexpected issuer');
  if (claims.aud !== clientId) throw new Error('Token was issued for another app');
  if (Number(claims.exp) * 1000 < Date.now()) throw new Error('Token has expired');
  if (nonce && claims.nonce !== nonce) throw new Error('Nonce does not match');
  if (claims.email_verified === false) throw new Error('That Google address is unverified');

  return claims;
}

export function isEmailAllowed(email) {
  const addr = String(email || '').toLowerCase().trim();
  if (!addr.includes('@')) return false;

  const extra = (process.env.ALLOWED_EMAILS || '').split(',')
    .map(s => s.trim().toLowerCase()).filter(Boolean);
  if (extra.includes(addr)) return true;

  const domains = (process.env.ALLOWED_EMAIL_DOMAINS || 'eturesports.com')
    .split(',').map(s => s.trim().toLowerCase().replace(/^@/, '')).filter(Boolean);
  return domains.includes(addr.split('@').pop());
}
