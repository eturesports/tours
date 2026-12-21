import { createHmac } from 'node:crypto';
import { startUrl, redirectUri, freshSecret } from '../../lib/google.js';

/* Step one: park state, nonce and the PKCE verifier in a short-lived signed
   cookie, then hand the browser to Google. */
export default function handler(req, res) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const secret = process.env.SESSION_SECRET;
  if (!clientId || !process.env.GOOGLE_CLIENT_SECRET || !secret) {
    return res.status(503).send('Google sign-in is not configured for this project yet.');
  }

  const state = freshSecret();
  const nonce = freshSecret();
  const verifier = freshSecret() + freshSecret();   /* 43-128 chars, per PKCE */

  const payload = Buffer.from(JSON.stringify({ state, nonce, verifier }), 'utf8').toString('base64url');
  const mac = createHmac('sha256', secret).update(payload).digest('base64url');

  res.setHeader('Set-Cookie',
    `eture_oauth=${payload}.${mac}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=600`);
  res.writeHead(302, {
    Location: startUrl({ clientId, redirect: redirectUri(req), state, nonce, verifier }),
  });
  res.end();
}
