import { useEffect, useMemo, useRef, useState } from 'react'
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { supabase, photoUrls } from '../lib/supabase'
import { fmt } from '../lib/format'
import { useApp } from '../App'

// Group photos that are close together (~25 km) into one place on the map.
function cluster(photos) {
  const out = []
  for (const p of photos) {
    const c = out.find(c => Math.abs(c.lat - p.lat) < .25 && Math.abs(c.lng - p.lng) < .25)
    if (c) c.items.push(p); else out.push({ lat: p.lat, lng: p.lng, items: [p] })
  }
  return out.map(c => ({ ...c, from: c.items.map(i => i.taken_on).filter(Boolean).sort()[0], to: c.items.map(i => i.taken_on).filter(Boolean).sort().at(-1),
    place: c.items.find(i => i.entries?.place)?.entries.place })).sort((a, b) => (b.to || '').localeCompare(a.to || ''))
}

function Fly({ target }) { const map = useMap(); useEffect(() => { if (target) map.flyTo([target.lat, target.lng], 9, { duration: 1.4 }) }, [target, map]); return null }
function Fit({ places }) {
  const map = useMap(), done = useRef(false)
  useEffect(() => { if (places.length && !done.current) { done.current = true; map.fitBounds(places.map(p => [p.lat, p.lng]), { padding: [70, 70], maxZoom: 6 }) } }, [places, map])
  return null
}

export default function Atlas() {
  const { openEntry, version } = useApp()
  const [photos, setPhotos] = useState([]), [urls, setUrls] = useState({}), [sel, setSel] = useState(null), [open, setOpen] = useState(false)
  useEffect(() => { (async () => {
    // Photos keep their own location when the phone saved one; otherwise they use the place picked for their memory.
    const { data } = await supabase.from('photos').select('path,lat,lng,taken_on,entry_id')
    const { data: ents } = await supabase.from('entries').select('id,place,title,lat,lng,happened_on')
    const byId = Object.fromEntries((ents || []).map(e => [e.id, e]))
    const ps = (data || []).map(p => { const e = byId[p.entry_id]
      return p.lat != null ? { ...p, entries: e } : e?.lat != null ? { ...p, lat: e.lat, lng: e.lng, taken_on: p.taken_on || e.happened_on, entries: e } : null }).filter(Boolean)
    setPhotos(ps); setUrls(await photoUrls(ps.map(p => p.path)))
  })() }, [version])
  const places = useMemo(() => cluster(photos), [photos])
  const icon = (c, k) => L.divIcon({ className: 'pin', iconSize: [58, 58], iconAnchor: [29, 29],
    html: `<div class="pin-in" style="animation-delay:${k * 90}ms">${urls[c.items[0].path] ? `<img src="${urls[c.items[0].path]}"/>` : ''}${c.items.length > 1 ? `<b>${c.items.length}</b>` : ''}</div>` })
  const name = c => c.place || `${c.lat.toFixed(1)}°, ${c.lng.toFixed(1)}°`

  return (
    <div className="page atlas">
      <div className="crest floating"><div className="mono sm">Atlas</div><small>{places.length} place{places.length === 1 ? '' : 's'} · {photos.length} photos</small></div>
      <MapContainer center={[30, -40]} zoom={2} minZoom={2} zoomControl={false} worldCopyJump className="map">
        <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png" attribution="&copy; OpenStreetMap &copy; CARTO" />
        <Fit places={places} /><Fly target={sel} />
        {places.map((c, k) => <Marker key={c.lat + ',' + c.lng} position={[c.lat, c.lng]} icon={icon(c, k)} eventHandlers={{ click: () => { setSel(c); setOpen(true) } }} />)}
      </MapContainer>
      {!photos.length && <p className="emptyline over">Pick a place when you add a memory and its photos will pin themselves here.</p>}
      {places.length > 0 && <div className={'ledger' + (open ? ' open' : '')}>
        <button className="grab-btn" onClick={() => setOpen(!open)} aria-label="Show places"><div className="grab" /><span>{sel ? name(sel) : 'Places'}</span></button>
        {sel && open ? <div className="place">
          <small>{sel.from && fmt(sel.from, { month: 'short', year: 'numeric' })}{sel.to && sel.to !== sel.from ? ` to ${fmt(sel.to, { month: 'short', year: 'numeric' })}` : ''} · {sel.items.length} photos</small>
          <div className="ps row">{sel.items.map(p => <button key={p.path} onClick={() => p.entry_id && openEntry(p.entry_id)}><img src={urls[p.path]} alt="" /></button>)}</div>
          <button className="link" onClick={() => setSel(null)}>All places</button></div>
          : <div className="lgs">{places.map(c => <button key={c.lat + ',' + c.lng} className="lg" onClick={() => { setSel(c); setOpen(true) }}>
            <b>{name(c)}</b><span>{c.to ? fmt(c.to, { month: 'short', year: 'numeric' }) : ''}</span></button>)}</div>}
      </div>}
    </div>
  )
}
