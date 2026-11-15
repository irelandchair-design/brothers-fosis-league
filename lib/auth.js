// Shared helpers for the Pages Functions (not routed: lives outside /functions)
const enc = new TextEncoder();
const COOKIE = 'fs_session';

async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(msg)));
  let b = ''; for (const x of sig) b += String.fromCharCode(x);
  return btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
}

export function configError(env) {
  const missing = ['ADMIN_CODE', 'SESSION_SECRET'].filter(k => !env[k]);
  if (!env.DATA) missing.push('DATA (KV binding)');
  return missing.length ? json({ error: 'Server not configured. Missing: ' + missing.join(', ') }, 500) : null;
}

export async function checkCode(env, code) {
  // Compare HMACs so the comparison is constant-length/constant-time
  const a = await hmac(env.SESSION_SECRET, 'code:' + String(code || '').trim());
  const b = await hmac(env.SESSION_SECRET, 'code:' + String(env.ADMIN_CODE).trim());
  return safeEqual(a, b);
}

export async function sessionCookie(env, days = 7) {
  const exp = Date.now() + days * 864e5;
  const token = `${exp}.${await hmac(env.SESSION_SECRET, 'session:' + exp)}`;
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${days * 86400}`;
}

export const clearCookie = `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;

export async function isAdmin(request, env) {
  if (!env.SESSION_SECRET) return false;
  const m = (request.headers.get('Cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  if (!m) return false;
  const [exp, sig] = m[1].split('.');
  if (!exp || !sig || +exp < Date.now()) return false;
  return safeEqual(sig, await hmac(env.SESSION_SECRET, 'session:' + exp));
}
