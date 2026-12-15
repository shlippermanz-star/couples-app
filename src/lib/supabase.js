import { createClient } from '@supabase/supabase-js'
import { createMock } from './mock'

// These two values are public by design: the database rules (in supabase/schema.sql)
// are what keep everyone except the two of you out.
export const supabase = import.meta.env.VITE_MOCK
  ? createMock()
  : createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)

// Signed photo links last an hour, since the photo bucket is private. Cached so pages reuse them.
const cache = {}
export async function photoUrls(paths) {
  const need = [...new Set(paths.filter(p => p && !cache[p]))]
  if (need.length) {
    const { data } = await supabase.storage.from('photos').createSignedUrls(need, 3600)
    ;(data || []).forEach(d => { cache[d.path] = d.signedUrl })
  }
  return Object.fromEntries(paths.filter(Boolean).map(p => [p, cache[p]]))
}
