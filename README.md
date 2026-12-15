# S · A — our private memory book

An installable web app for two. Only your two logins can see anything.

## What's in it
- **Home**: days together, countdown to the next big thing, latest memory, "this day" throwback, bucket list progress, milestones
- **Journal**: dates (place, rating, cost, notes, photos) and memories, with search; tap any to open it full screen
- **Photos**: "this day" across the years as a fan of prints, plus every photo by month
- **Atlas**: dark world map with your photos pinned where they happened (pick a place when adding a memory)
- **Plans**: bucket list by category (tick one off and turn it into a memory), goals with progress, and "Us" settings
- **Fun bits**: love notes that arrive as a sealed envelope, "pick our next date" spinner, "Our year" story recap, live updates when your partner adds something

## How it's built
- React + Vite front end (`src/`), styled per `DESIGN.md`
- Supabase for login, database and private photo storage (`supabase/schema.sql` has every table and privacy rule)
- Vercel hosting; `api/ping.js` runs daily so the free database never pauses
- Everything runs on free tiers

## Local run
Copy `.env.example` to `.env` and fill in the two Supabase values, then `npm install && npm run dev`.
To try it with made-up data and no database: `VITE_MOCK=1 npm run dev`.
