import { useEffect, useRef, useState } from 'react'

// Type a place and pick it from the list, so the memory can be pinned on the map.
// iPhones remove the location from photos when they're uploaded from a browser, so this is how the map knows where things happened.
// Uses Photon, a free place search built on OpenStreetMap.
export default function PlaceInput({ value, lat, onChange }) {
  const [q, setQ] = useState(value || ''), [list, setList] = useState([]), [open, setOpen] = useState(false)
  const timer = useRef()
  useEffect(() => {
    clearTimeout(timer.current)
    if (!open || q.trim().length < 3) { setList([]); return }
    timer.current = setTimeout(async () => {
      try {
        const r = await fetch(`https://photon.komoot.io/api/?limit=5&q=${encodeURIComponent(q)}`)
        const j = await r.json()
        setList(j.features.map(f => {
          const p = f.properties, [lng, la] = f.geometry.coordinates
          const name = [p.name, p.city !== p.name ? p.city : null, p.state, p.country].filter(Boolean)
          return { label: name.slice(0, 3).join(', '), short: [p.name, p.city !== p.name ? p.city : p.country].filter(Boolean).join(', '), lat: la, lng }
        }))
      } catch { setList([]) }
    }, 300)
    return () => clearTimeout(timer.current)
  }, [q, open])
  return (
    <div className="place-in">
      <input value={q} placeholder="Rideau Canal, Ottawa" autoComplete="off"
        onChange={e => { setQ(e.target.value); setOpen(true); onChange({ place: e.target.value, lat: null, lng: null }) }}
        onBlur={() => setTimeout(() => setOpen(false), 200)} />
      {lat != null && <span className="pinned" title="Pinned on the map">◆</span>}
      {open && list.length > 0 && <div className="sugg">{list.map(s =>
        <button type="button" key={s.label + s.lat} onMouseDown={e => e.preventDefault()}
          onClick={() => { setQ(s.short); setOpen(false); onChange({ place: s.short, lat: s.lat, lng: s.lng }) }}>{s.label}</button>)}</div>}
    </div>
  )
}
