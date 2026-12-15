// Runs once a day on Vercel (see vercel.json) so the free Supabase project never goes to sleep.
export default async function handler(req, res) {
  const url = process.env.VITE_SUPABASE_URL, key = process.env.VITE_SUPABASE_ANON_KEY
  const r = await fetch(`${url}/rest/v1/heartbeat?select=id`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })
  res.status(r.ok ? 200 : 500).json({ ok: r.ok })
}
