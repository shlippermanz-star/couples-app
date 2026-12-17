import { supabase } from './supabase'

// Every photo with a location: its own GPS if the phone kept it, otherwise the place picked for its memory.
export async function placedPhotos() {
  const [{ data }, { data: ents }] = await Promise.all([
    supabase.from('photos').select('path,lat,lng,taken_on,entry_id'),
    supabase.from('entries').select('id,place,title,lat,lng,happened_on')])
  const byId = Object.fromEntries((ents || []).map(e => [e.id, e]))
  return (data || []).map(p => { const e = byId[p.entry_id]
    return p.lat != null ? { ...p, entry: e } : e?.lat != null ? { ...p, lat: e.lat, lng: e.lng, taken_on: p.taken_on || e.happened_on, entry: e } : null }).filter(Boolean)
}

// Groups photos taken close together (about 25 km) into one place, newest place first.
export function cluster(photos) {
  const out = []
  for (const p of photos) {
    const c = out.find(c => Math.abs(c.lat - p.lat) < .25 && Math.abs(c.lng - p.lng) < .25)
    if (c) c.items.push(p); else out.push({ lat: p.lat, lng: p.lng, items: [p] })
  }
  return out.map(c => { const days = c.items.map(i => i.taken_on).filter(Boolean).sort()
    const place = c.items.find(i => i.entry?.place)?.entry.place
    return { ...c, from: days[0], to: days.at(-1), name: place ? place.split(',')[0] : `${c.lat.toFixed(1)}°, ${c.lng.toFixed(1)}°`, full: place,
      memories: new Set(c.items.map(i => i.entry_id).filter(Boolean)).size } }).sort((a, b) => (b.to || '').localeCompare(a.to || ''))
}

// Straight-line distance in km between two places.
export function km(a, b) {
  const r = x => x * Math.PI / 180, dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}
