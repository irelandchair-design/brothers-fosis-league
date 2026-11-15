import { json, isAdmin, configError } from '../../lib/auth.js';

const KEY = 'tournament';
const MAX_BYTES = 256 * 1024;

export async function onRequestGet({ env }) {
  if (!env.DATA) return configError(env);
  const raw = await env.DATA.get(KEY);
  return json(raw ? JSON.parse(raw) : {});
}

export async function onRequestPut({ request, env }) {
  const bad = configError(env); if (bad) return bad;
  if (!(await isAdmin(request, env))) return json({ error: 'Unauthorised' }, 401);

  const text = await request.text();
  if (text.length > MAX_BYTES) return json({ error: 'Payload too large' }, 413);
  let d; try { d = JSON.parse(text); } catch { return json({ error: 'Invalid JSON' }, 400); }
  if (!d || typeof d !== 'object' || !Array.isArray(d.teams) || !Array.isArray(d.matches) || typeof d.settings !== 'object')
    return json({ error: 'Invalid tournament data' }, 400);

  const str = (v, n = 120) => String(v ?? '').slice(0, n);
  const score = v => (v === '' || v === null || v === undefined) ? '' : Math.max(0, Math.min(99, parseInt(v, 10) || 0));
  const src = x => (x && typeof x === 'object') ? {
    t: ['seed', 'win', 'lose'].includes(x.t) ? x.t : 'seed', g: str(x.g, 4),
    p: Math.max(1, Math.min(16, parseInt(x.p, 10) || 1)), m: str(x.m, 20),
  } : null;
  const clean = {
    settings: Object.fromEntries(Object.entries(d.settings).slice(0, 40).map(([k, v]) => [str(k, 40), typeof v === 'number' ? v : str(v, 600)])),
    teams: d.teams.slice(0, 64).map(t => ({
      id: str(t.id, 20), name: str(t.name, 60), group: str(t.group, 4),
      penalty: Math.max(0, Math.min(99, parseInt(t.penalty, 10) || 0)), penaltyNote: str(t.penaltyNote, 120),
    })),
    matches: d.matches.slice(0, 400).map(m => ({
      id: str(m.id, 20), order: Math.max(0, Math.min(9999, parseInt(m.order, 10) || 0)), time: str(m.time, 5), pitch: str(m.pitch, 12), stage: str(m.stage, 24),
      home: str(m.home, 20), away: str(m.away, 20), hs: score(m.hs), as: score(m.as),
      status: ['upcoming', 'live', 'ft'].includes(m.status) ? m.status : 'upcoming', label: str(m.label, 60),
      pw: ['home', 'away'].includes(m.pw) ? m.pw : '',
      hsrc: src(m.hsrc), asrc: src(m.asrc),
    })),
    updatedAt: new Date().toISOString(),
  };
  await env.DATA.put(KEY, JSON.stringify(clean));
  return json({ ok: true, updatedAt: clean.updatedAt });
}
