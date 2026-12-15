// Sends a phone notification to the two of you. Called only by the database itself
// (triggers and the daily schedule), which proves itself with a secret header.
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3'

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

Deno.serve(async req => {
  const { data: cfg } = await db.from('push_config').select('*').single()
  if (!cfg || req.headers.get('x-hook-secret') !== cfg.hook_secret) return new Response('no', { status: 401 })
  const { title, body, url = '/', exclude } = await req.json()
  webpush.setVapidDetails(cfg.subject, cfg.vapid_public, cfg.vapid_private)
  let q = db.from('push_subs').select('*')
  if (exclude) q = q.neq('user_id', exclude)
  const { data: subs } = await q
  let sent = 0
  for (const s of subs ?? []) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title, body, url }))
      sent++
    } catch (e) {
      // The phone unsubscribed or the app was removed: forget that subscription.
      if (e?.statusCode === 404 || e?.statusCode === 410) await db.from('push_subs').delete().eq('endpoint', s.endpoint)
    }
  }
  return Response.json({ sent, of: subs?.length ?? 0 })
})
