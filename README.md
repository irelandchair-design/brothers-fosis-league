# Inter-ISoc Brothers 5-a-Side: tournament site

Live fixtures, results and standings for the Week of Change charity tournament, with a private organiser dashboard.

- **Public page** (`/`): live and next matches, group tables (penalties deducted), fixtures and results, teams. Refreshes every 20 seconds.
- **Organiser dashboard** (`/admin`): sign in with the organiser access code, then set the number of teams, names and groups, generate a round-robin, add knockout matches, enter scores, mark games live or full time, and add penalty points. Changes save automatically.

Static `public/` front end + API handlers in `functions/api/`, served by a Cloudflare Worker (`worker/index.js`) with data in a Durable Object. No build step and no framework.

```
public/index.html        the whole front end (public + admin)
functions/api/data.js    GET tournament data / PUT (admin only)
functions/api/login.js   POST access code -> session cookie
functions/api/logout.js  POST clear session
functions/api/session.js GET {admin: true|false}
lib/auth.js              signed-cookie auth helpers
```

## Deploy

The repo works as a **Cloudflare Worker** (recommended, uses `wrangler.jsonc`) or as a Pages project.

### As a Worker
1. Cloudflare → Workers & Pages → Create → import this GitHub repo. Deploy command: `npx wrangler deploy` (the default). No build command.
2. Nothing else to configure: the access code is built into `lib/auth.js` (server-side only). To override it without editing code, add a Cloudflare secret `ADMIN_CODE` (and optionally `SESSION_SECRET`).
3. Push a commit to redeploy. Storage is a Durable Object created automatically on deploy; no KV setup needed.
4. Open `https://<worker>.<you>.workers.dev/admin` and sign in.

### As a Pages project (alternative)
Build output directory `public`, no build command; bind a KV namespace as `DATA`; add the same two secrets; redeploy.

## Using the dashboard on the day

- **Teams & penalties**: use − / + to set the team count, rename teams, put them in Group A/B/C/D (or no group for a single league). Penalty points are deducted from the table; the reason shows on the team card.
- **Fixtures & scores**: *Generate fixtures* builds a round-robin in each group across your pitches without anyone playing back-to-back where possible. Add semis or a final with *+ Knockout match*. Typing a score on an upcoming game marks it **Live**; switch to **Full time** when the whistle goes. Only full-time group games count in the table.
- **Tournament**: name, date, venue, donation link, points for a win or draw, how many teams advance from each group.

Changing the access code: update `ADMIN_CODE` and redeploy. The code is never stored in the repo, so it stays private even if the repo is public. Changing `SESSION_SECRET` signs everyone out.

## Run locally

```bash
cp .dev.vars.example .dev.vars
npm install
npm run dev                      # http://localhost:8787
```
