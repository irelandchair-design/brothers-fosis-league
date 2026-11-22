import { json, whoAmI, configError } from '../../lib/auth.js';
import { KEY, applyOps } from '../../lib/league.js';

const MAX_BYTES = 1024 * 1024;

export async function onRequestGet({ env }) {
  if (!env.DATA) return configError(env);
  const raw = await env.DATA.get(KEY);
  return json(raw ? (typeof raw === 'string' ? JSON.parse(raw) : raw) : {});
}

// Body: { ops: [ {t:'match', v:{...}}, {t:'team', v:{...}}, ... ] }
export async function onRequestPost({ request, env }) {
  const bad = configError(env); if (bad) return bad;
  const who = await whoAmI(request, env);
  if (who === null) return json({ error: 'Unauthorised' }, 401);
  const text = await request.text();
  if (text.length > MAX_BYTES) return json({ error: 'Too much data in one save' }, 413);
  let body; try { body = JSON.parse(text); } catch { return json({ error: 'Invalid JSON' }, 400); }
  if (!body || !Array.isArray(body.ops)) return json({ error: 'Expected { ops: [...] }' }, 400);

  let doc;
  if (env.MUTATE) doc = await env.MUTATE(body.ops, who);       // atomic inside the Durable Object
  else {                                                         // Pages + KV fallback
    const raw = await env.DATA.get(KEY);
    doc = applyOps(raw ? JSON.parse(raw) : {}, body.ops, who);
    await env.DATA.put(KEY, JSON.stringify(doc));
  }
  return json({ ok: true, doc });
}
