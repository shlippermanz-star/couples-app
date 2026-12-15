# S · A — our private memory book

Installable web app for two. React + Vite front end, Supabase for login, data and photos, hosted on Vercel. All free tiers.

- `supabase/schema.sql` — database tables and privacy rules
- `DESIGN.md` — colours, fonts and component rules
- `api/ping.js` + `vercel.json` — daily keep-alive so the free database never pauses

Local run: copy `.env.example` to `.env`, fill in the two Supabase values, then `npm install && npm run dev`.
