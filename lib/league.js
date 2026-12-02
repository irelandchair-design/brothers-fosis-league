// League data model shared by the Worker (Durable Object) and Pages fallback.
// Edits arrive as small operations so several organisers can work at once
// without overwriting each other's changes.
export const KEY = 'league';

const str = (v, n = 120) => String(v ?? '').slice(0, n);
const int = (v, min, max, d = 0) => { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : d; };
const id = v => str(v, 24).replace(/[^\w-]/g, '');
// Only small embedded images are accepted as logos.
const img = (v, max) => { v = String(v ?? ''); return /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length <= max ? v : ''; };
const ids = (a, n) => (Array.isArray(a) ? a : []).slice(0, n).map(id).filter(Boolean);

export function cleanSettings(s) {
  const o = {};
  if (!s || typeof s !== 'object') return o;
  for (const [k, v] of Object.entries(s).slice(0, 60)) {
    if (k === 'logo') { o.logo = img(v, 200000); continue; }
    o[str(k, 40)] = typeof v === 'number' || typeof v === 'boolean' ? v : str(v, 1000);
  }
  return o;
}

export function cleanTeam(t) {
  t = t || {};
  return {
    id: id(t.id), name: str(t.name, 60), short: str(t.short, 5).toUpperCase(), logo: img(t.logo, 80000),
    penalty: int(t.penalty, 0, 99), penaltyNote: str(t.penaltyNote, 120),
    players: (Array.isArray(t.players) ? t.players : []).slice(0, 40).map(p => ({
      id: id(p.id), name: str(p.name, 60),
      num: p.num === '' || p.num == null ? '' : int(p.num, 0, 99),
      pos: ['GK', 'DEF', 'MID', 'FWD'].includes(p.pos) ? p.pos : '',
      captain: !!p.captain,
    })).filter(p => p.id),
  };
}

const src = x => (x && typeof x === 'object') ? { t: ['pos', 'win'].includes(x.t) ? x.t : 'pos', p: int(x.p, 1, 16, 1), m: id(x.m) } : null;
const sheetSide = s => ({ starters: ids(s?.starters, 25), subs: ids(s?.subs, 25), gk: id(s?.gk) });

export function cleanMatch(m) {
  m = m || {};
  return {
    id: id(m.id), order: int(m.order, 0, 99999), round: int(m.round, 0, 999),
    stage: ['League', 'Semi-final', 'Final', 'Friendly'].includes(m.stage) ? m.stage : 'League',
    date: /^\d{4}-\d{2}-\d{2}$/.test(m.date) ? m.date : '',
    time: /^\d{2}:\d{2}$/.test(m.time) ? m.time : '',
    venue: str(m.venue, 100),
    home: id(m.home), away: id(m.away),
    status: ['scheduled', 'live', 'ft', 'postponed'].includes(m.status) ? m.status : 'scheduled',
    pw: ['home', 'away'].includes(m.pw) ? m.pw : '',
    hsrc: src(m.hsrc), asrc: src(m.asrc),
    sheet: { home: sheetSide(m.sheet?.home), away: sheetSide(m.sheet?.away) },
    events: (Array.isArray(m.events) ? m.events : []).slice(0, 80).map(e => ({
      id: id(e.id), type: ['goal', 'og', 'yellow', 'red'].includes(e.type) ? e.type : 'goal',
      side: e.side === 'away' ? 'away' : 'home', player: id(e.player), assist: id(e.assist),
      min: e.min === '' || e.min == null ? '' : int(e.min, 0, 150),
    })).filter(e => e.id),
    note: str(m.note, 200), by: str(m.by, 40), at: str(m.at, 30),
  };
}

function upsert(list, item, max) {
  if (!item.id) return list;
  const i = list.findIndex(x => x.id === item.id);
  if (i < 0) { if (list.length < max) list.push(item); } else list[i] = item;
  return list;
}

export function applyOps(doc, ops, who) {
  doc = doc && typeof doc === 'object' ? doc : {};
  doc.settings = doc.settings || {}; doc.teams = doc.teams || []; doc.matches = doc.matches || [];
  const now = new Date().toISOString(), by = str(who, 40);
  for (const op of (Array.isArray(ops) ? ops : []).slice(0, 1500)) {
    if (!op || typeof op !== 'object') continue;
    switch (op.t) {
      case 'settings': Object.assign(doc.settings, cleanSettings(op.v)); break;
      case 'team': upsert(doc.teams, cleanTeam(op.v), 40); break;
      case 'delTeam': doc.teams = doc.teams.filter(x => x.id !== op.id); break;
      case 'teamOrder': { const pos = new Map(ids(op.v, 60).map((x, i) => [x, i])); doc.teams.sort((a, b) => (pos.get(a.id) ?? 99) - (pos.get(b.id) ?? 99)); break; }
      case 'match': { const m = cleanMatch(op.v); m.by = by; m.at = now; upsert(doc.matches, m, 1500); break; }
      case 'delMatch': doc.matches = doc.matches.filter(x => x.id !== op.id); break;
      case 'setMatches': doc.matches = (Array.isArray(op.v) ? op.v : []).slice(0, 1500).map(cleanMatch); break;
      case 'replace': {
        const v = op.v || {};
        doc = { settings: cleanSettings(v.settings), teams: (v.teams || []).slice(0, 40).map(cleanTeam), matches: (v.matches || []).slice(0, 1500).map(cleanMatch) };
        break;
      }
    }
  }
  doc.updatedAt = now; doc.updatedBy = by;
  return doc;
}
