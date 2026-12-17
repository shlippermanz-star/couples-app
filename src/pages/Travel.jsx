import { useCallback, useEffect, useMemo, useState } from 'react'
import { photoUrls } from '../lib/supabase'
import { fmt } from '../lib/format'
import { placedPhotos, cluster, km } from '../lib/places'
import Globe from '../components/Globe'
import { useApp } from '../App'

const when = c => c.from ? (c.to && c.to.slice(0, 7) !== c.from.slice(0, 7) ? `${fmt(c.from, { month: 'short', year: 'numeric' })} to ${fmt(c.to, { month: 'short', year: 'numeric' })}` : fmt(c.from, { month: 'short', year: 'numeric' })) : ''

// Everywhere you have been, on a globe you can spin. Tap a pin (or a place in the list) to see its photos.
export default function Travel() {
  const { openEntry, openAdd, version } = useApp()
  const [photos, setPhotos] = useState([]), [urls, setUrls] = useState({}), [sel, setSel] = useState(null), [view, setView] = useState('globe')
  useEffect(() => { (async () => { const ps = await placedPhotos(); setPhotos(ps); setUrls(await photoUrls(ps.map(p => p.path))) })() }, [version])
  const places = useMemo(() => cluster(photos), [photos])
  const pins = useMemo(() => places.map(p => ({ lat: p.lat, lng: p.lng })), [places])
  useEffect(() => { if (places.length && sel == null) setSel(0) }, [places, sel])
  const pick = useCallback(i => setSel(i), [])
  const countries = new Set(places.map(p => p.full?.split(',').at(-1).trim()).filter(Boolean)).size
  const total = places.slice(1).reduce((a, p, i) => a + km(places[i], p), 0)
  const c = sel != null ? places[sel] : null
  return (
    <div className="page travel">
      <h1>Where we have been</h1>
      <small className="sub">{places.length} place{places.length === 1 ? '' : 's'}{countries ? ` · ${countries} countr${countries === 1 ? 'y' : 'ies'}` : ''}{total > 0 ? ` · ${Math.round(total).toLocaleString()} km` : ''}</small>
      <div className="chips">{[['globe', 'Globe'], ['list', 'List']].map(([k, l]) => <button key={k} className={view === k ? 'on' : ''} onClick={() => setView(k)}>{l}</button>)}</div>
      {view === 'globe' ? <>
        <div className="globe-wrap"><Globe places={pins} sel={sel} onPick={pick} size={330} /></div>
        <small className="hint center">{places.length ? 'Drag to spin. Tap a point to open it.' : ''}</small>
      </> : <div className="stagger">{places.map((p, i) => <button key={p.lat + ',' + p.lng} className={'lg' + (i === sel ? ' on' : '')} onClick={() => { setSel(i); setView('globe') }}>
        <b>{p.name}</b><span>{p.items.length} photo{p.items.length > 1 ? 's' : ''} · {when(p)}</span></button>)}</div>}
      {!places.length && <button className="emptyline big" onClick={() => openAdd({ kind: 'memory' })}>Pick a place when you add a memory and its photos will pin themselves to the globe. <u>Add a memory</u></button>}
      {c && view === 'globe' && <div className="card place-card" key={sel}>
        <div className="row-b"><h3>{c.name}</h3><small>{c.memories || c.items.length} {c.memories ? `memor${c.memories > 1 ? 'ies' : 'y'}` : 'photos'} · {when(c)}</small></div>
        <div className="ps row">{c.items.slice(0, 4).map(p => <button key={p.path} onClick={() => p.entry_id && openEntry(p.entry_id)}><img src={urls[p.path]} alt="" /></button>)}</div>
        {c.items[0]?.entry_id && <button className="link" onClick={() => openEntry(c.items[0].entry_id)}>Open {c.name}</button>}
      </div>}
    </div>
  )
}
