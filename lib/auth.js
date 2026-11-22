// Shared helpers for the Pages Functions (not routed: lives outside /functions)
const enc = new TextEncoder();
const COOKIE = 'fs_session';

// Built-in settings. Cloudflare secrets with the same names override these if you ever add them.
// This file runs on the server only and is never sent to visitors. Keep the GitHub repo private.
const DEFAULT_ADMIN_CODE = 'goatstappen';
const DEFAULT_SESSION_SECRET = 'L8bfFtct_bH5Km4IXZ0nGAaaA9bvTHZcfqAaK2OUlhs';

function cfg(env) {
  return {
    code: env.ADMIN_CODE || DEFAULT_ADMIN_CODE,
    secret: env.SESSION_SECRET || DEFAULT_SESSION_SECRET,
  };
}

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
  const missing = [];
  if (!env.DATA) missing.push('storage');
  return missing.length ? json({ error: 'Server not configured. Missing: ' + missing.join(', ') }, 500) : null;
}

export async function checkCode(env, code) {
  // Compare HMACs so the comparison is constant-length/constant-time
  const { code: real, secret } = cfg(env);
  const a = await hmac(secret, 'code:' + String(code || '').trim());
  const b = await hmac(secret, 'code:' + String(real).trim());
  return safeEqual(a, b);
}

const b64 = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = s => { try { return decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))); } catch { return ''; } };

export async function sessionCookie(env, name = '', days = 14) {
  const exp = Date.now() + days * 864e5;
  const who = b64(String(name || 'Organiser').slice(0, 40));
  const token = `${exp}.${who}.${await hmac(cfg(env).secret, 'session:' + exp + ':' + who)}`;
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${days * 86400}`;
}

export const clearCookie = `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;

// Returns the organiser's name if the request carries a valid session, otherwise null.
export async function whoAmI(request, env) {
  const m = (request.headers.get('Cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  if (!m) return null;
  const [exp, who, sig] = m[1].split('.');
  if (!exp || !who || !sig || +exp < Date.now()) return null;
  if (!safeEqual(sig, await hmac(cfg(env).secret, 'session:' + exp + ':' + who))) return null;
  return unb64(who) || 'Organiser';
}

export async function isAdmin(request, env) { return (await whoAmI(request, env)) !== null; }
