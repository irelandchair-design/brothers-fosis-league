import { json, whoAmI } from '../../lib/auth.js';
export const onRequestGet = async ({ request, env }) => {
  const name = await whoAmI(request, env);
  return json({ admin: name !== null, name: name || '' });
};
