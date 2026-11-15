import { json, isAdmin } from '../../lib/auth.js';
export const onRequestGet = async ({ request, env }) => json({ admin: await isAdmin(request, env) });
