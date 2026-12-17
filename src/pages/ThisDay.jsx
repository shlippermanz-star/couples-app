import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase, photoUrls } from '../lib/supabase'
import { localDay } from '../lib/format'
import { useApp } from '../App'

// Photos taken on this calendar day in past years. Tap the photo for the next one,
// or tap a year on the slider. The arrows at the top move to the day before or after.
export default function ThisDay() {
  const { openEntry, openAdd, version } = useApp()
  const [params, setParams] = useSearchParams()
  const md = params.get('d') || localDay().slice(5)
  const [photos, setPhotos] = useState(null), [ents, setEnts] = useState({}), [urls, setUrls] = useState({}), [k, setK] = useState(0)
  useEffect(() => { (async () => {
    const [p, e] = await Promise.all([supabase.from('photos').select('path,taken_on,created_at,entry_id'), supabase.from('entries').select('id,title,place,notes,happened_on')])
    const day = x => (x.taken_on || x.created_at).slice(0, 10)
    const list = (p.data || []).map(x => ({ ...x, day: day(x) })).filter(x => x.day.slice(5) === md && x.day < localDay()).sort((a, b) => a.day.localeCompare(b.day))
    setEnts(Object.fromEntries((e.data || []).map(x => [x.id, x]))); setPhotos(list); setUrls(await photoUrls(list.map(x => x.path)))
  })() }, [version, md])
  const years = useMemo(() => [...new Set((photos || []).map(p => p.day.slice(0, 4)))], [photos])
  // Start on the year from the link (Home's year rings), otherwise the most recent year.
  useEffect(() => { if (!photos?.length) return; const y = params.get('y'); const i = y ? photos.findIndex(p => p.day.startsWith(y)) : -1
    setK(i >= 0 ? i : photos.findIndex(p => p.day.startsWith(years.at(-1)))) }, [photos]) // eslint-disable-line react-hooks/exhaustive-deps

  const shift = n => { const d = new Date(`2024-${md}T12:00:00`); d.setDate(d.getDate() + n); setParams({ d: d.toISOString().slice(5, 10) }) }
  const label = new Date(`2024-${md}T12:00:00`).toLocaleDateString('en-CA', { month: 'long', day: 'numeric' })
  if (!photos) return <div className="page" />
  const p = photos[k], e = p && ents[p.entry_id], ago = p && new Date().getFullYear() - +p.day.slice(0, 4)
  return (
    <div className="page thisday">
      <div className="td-day"><button onClick={() => shift(-1)} aria-label="Day before">‹</button><h1>{label}</h1><button onClick={() => shift(1)} aria-label="Day after">›</button></div>
      {!photos.length ? <button className="emptyline big" onClick={() => openAdd({ kind: 'memory' })}>No photos from {label} yet. Photos you add will come back here every year. <u>Add a memory</u></button> : <>
        <button className="td-frame" onClick={() => setK((k + 1) % photos.length)} aria-label="Next photo">
          <img key={p.path} src={urls[p.path]} alt="" />
          <span className="td-bars">{photos.map((x, i) => <i key={x.path} className={i <= k ? 'on' : ''} />)}</span>
        </button>
        <div className="td-cap">
          <small>{ago === 1 ? '1 year ago' : `${ago} years ago`} · {p.day.slice(0, 4)}{e?.place ? ` · ${e.place.split(',')[0]}` : ''}</small>
          <h2>{e?.title || 'A photo from this day'}</h2>
          {e?.notes && <p className="clamp">{e.notes}</p>}
          {e && <button className="link" onClick={() => openEntry(e.id)}>Open the memory</button>}
        </div>
        {years.length > 0 && <div className="yslider" style={{ '--n': years.length }}>
          <span className="yline" />
          {years.map(y => <button key={y} className={p.day.startsWith(y) ? 'on' : ''} onClick={() => setK(photos.findIndex(x => x.day.startsWith(y)))}><i />{y}</button>)}
        </div>}
        <small className="td-hint">Tap the photo for the next one, or pick a year.</small>
      </>}
    </div>
  )
}
