import { json, configError, checkCode, sessionCookie } from '../../lib/auth.js';

export async function onRequestPost({ request, env }) {
  const bad = configError(env); if (bad) return bad;
  let body = {}; try { body = await request.json(); } catch {}
  if (await checkCode(env, body.code)) {
    return json({ ok: true }, 200, { 'set-cookie': await sessionCookie(env) });
  }
  await new Promise(r => setTimeout(r, 800)); // slow down guessing
  return json({ error: 'Incorrect access code.' }, 401);
}
