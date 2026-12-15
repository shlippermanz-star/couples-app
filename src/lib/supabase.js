import { createClient } from '@supabase/supabase-js'

// These two values are public by design: the database rules (in supabase/schema.sql)
// are what keep everyone except the two of you out.
export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)

// Signed photo links last an hour, since the photo bucket is private.
export async function photoUrls(paths) {
  if (!paths.length) return {}
  const { data } = await supabase.storage.from('photos').createSignedUrls(paths, 3600)
  return Object.fromEntries((data || []).map(d => [d.path, d.signedUrl]))
}
