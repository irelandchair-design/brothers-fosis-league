# FOSIS Inter-ISoc League

Website for the FOSIS 11-a-side league between ISocs: upcoming fixtures, results, league table, team sheets, squads and top-10 player stats, with an organiser dashboard.

## Public site
- **Home**: next/live match, upcoming games, latest results, table, top scorers
- **Fixtures**: upcoming games only (dates can be TBC or changed; postponed games stay listed)
- **Results**: played games, newest first, plus Excel download
- **Table**: league table (penalty points deducted), end-of-season final/semis
- **Stats**: top 10 for goals, assists, clean sheets and discipline
- **Teams**: each ISoc's squad with appearances, goals, assists, clean sheets, cards and suspensions
- **Match pages**: score, scorers with assists, cards timeline and both team sheets

## Organiser dashboard (`/admin`)
Sign in with the organiser code and your name (edits are stamped with who made them). Several organisers can edit at the same time; each save only touches the match/team/setting that changed.
- **Matches & team sheets**: change dates, kick-off, venue and status (Scheduled / Live / Full time / Postponed); open a match to pick the XI and subs, choose the goalkeeper, and add goals (with assists), own goals and yellow/red cards. The score comes from the goals.
- **Teams & squads**: teams, short codes, penalty points, squads of up to 20 (number, name, position, captain); paste a list of names to add a squad quickly.
- **Season setup**: name, season, once/twice, end-of-season format (top-2 final, top-4 semis + final, or none), points, suspension rules, fixture generator (first date + gap), and reset options.

Suspensions: a red card bans the player for the next *N* team matches; every *Y* yellow cards bans them for the next match (both configurable).

## How it runs
Static front end in `public/`, API handlers in `functions/api/`, shared data model in `lib/league.js`, served by a Cloudflare Worker (`worker/index.js`) with the data in a Durable Object (created automatically on deploy). Pushing to `main` redeploys.

The organiser code is set in `lib/auth.js` (server-side only). A Cloudflare secret named `ADMIN_CODE` overrides it.

## Run locally
```bash
npm install
npm run dev      # http://localhost:8787
```
