// Cloudflare Worker entry point.
// Static files in /public are served automatically; anything that isn't a file
// (the /api/* routes) runs through here. Tournament data lives in a Durable Object,
// which Cloudflare creates on deploy, so no storage needs to be set up by hand.
import { DurableObject } from 'cloudflare:workers';
import * as data from '../functions/api/data.js';
import * as login from '../functions/api/login.js';
import * as logout from '../functions/api/logout.js';
import * as session from '../functions/api/session.js';

export class TournamentStore extends DurableObject {
  async get(key) { return (await this.ctx.storage.get(key)) ?? null; }
  async put(key, value) { await this.ctx.storage.put(key, value); }
}

const routes = { '/api/data': data, '/api/login': login, '/api/logout': logout, '/api/session': session };

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const mod = routes[url.pathname];
    if (!mod) {
      if (url.pathname === '/admin') return Response.redirect(new URL('/#admin', url), 302);
      return env.ASSETS.fetch(request);
    }
    const method = request.method.charAt(0) + request.method.slice(1).toLowerCase();
    const handler = mod['onRequest' + method] || mod.onRequest;
    if (!handler) return new Response('Method not allowed', { status: 405 });

    // Use a KV namespace if one is bound as DATA, otherwise the built-in Durable Object store.
    let DATA = env.DATA;
    if (!DATA && env.STORE) {
      const stub = env.STORE.get(env.STORE.idFromName('tournament'));
      DATA = { get: k => stub.get(k), put: (k, v) => stub.put(k, v) };
    }
    return handler({ request, env: { ...env, DATA }, ctx });
  },
};
