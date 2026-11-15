# Inter-ISoc Brothers 5-a-Side: tournament site

Live fixtures, results and standings for the Week of Change charity tournament, with a private organiser dashboard.

- **Public page** (`/`): live and next matches, group tables (penalties deducted), fixtures and results, teams. Refreshes every 20 seconds.
- **Organiser dashboard** (`/admin`): sign in with the organiser access code, then set the number of teams, names and groups, generate a round-robin, add knockout matches, enter scores, mark games live or full time, and add penalty points. Changes save automatically.

Built as a Cloudflare Pages site: static `public/` + Pages Functions in `functions/` + one KV namespace for storage. No build step and no framework.

```
public/index.html        the whole front end (public + admin)
functions/api/data.js    GET tournament data / PUT (admin only)
functions/api/login.js   POST access code -> session cookie
functions/api/logout.js  POST clear session
functions/api/session.js GET {admin: true|false}
lib/auth.js              signed-cookie auth helpers
```

## Deploy (about 5 minutes)

1. **Create a new GitHub repo** (e.g. `isoc-5-a-side`) and push this folder to it:
   ```bash
   git init && git add . && git commit -m "Tournament site"
   git branch -M main
   git remote add origin https://github.com/<you>/isoc-5-a-side.git
   git push -u origin main
   ```
2. **Create the KV namespace**: Cloudflare dashboard → *Storage & Databases* → *KV* → *Create* → name it `fivea-side-data`.
3. **Create the Pages project**: *Workers & Pages* → *Create* → *Pages* → *Connect to Git* → choose the repo.
   - Framework preset: **None**
   - Build command: *(leave empty)*
   - Build output directory: **`public`**
4. In the project, open **Settings → Bindings → Add → KV namespace**:
   - Variable name: **`DATA`** → namespace `fivea-side-data`
5. **Settings → Variables and Secrets** (Production), add these two, both as **Secret**:
   | Name | Value |
   |---|---|
      | `ADMIN_CODE` | your organiser access code |
   | `SESSION_SECRET` | a long random string (e.g. `openssl rand -hex 32`) |
6. **Deployments → Retry deployment** (bindings and secrets only apply to new deploys).
7. Visit `https://<project>.pages.dev/admin`, sign in, add your teams, and generate fixtures.

Optional: *Custom domains* → add something like `5aside.ucdisoc.ie`.

## Using the dashboard on the day

- **Teams & penalties**: use − / + to set the team count, rename teams, put them in Group A/B/C/D (or no group for a single league). Penalty points are deducted from the table; the reason shows on the team card.
- **Fixtures & scores**: *Generate fixtures* builds a round-robin in each group across your pitches without anyone playing back-to-back where possible. Add semis or a final with *+ Knockout match*. Typing a score on an upcoming game marks it **Live**; switch to **Full time** when the whistle goes. Only full-time group games count in the table.
- **Tournament**: name, date, venue, donation link, points for a win or draw, how many teams advance from each group.

Changing the access code: update `ADMIN_CODE` and redeploy. The code is never stored in the repo, so it stays private even if the repo is public. Changing `SESSION_SECRET` signs everyone out.

## Run locally

```bash
cp .dev.vars.example .dev.vars
npm install
npm run dev                      # http://localhost:8788
```
