import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase, photoUrls } from '../lib/supabase'
import { fmt, stars } from '../lib/format'

export default function Journal() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'dates'
  const [entries, setEntries] = useState([]), [photos, setPhotos] = useState([]), [urls, setUrls] = useState({})
  useEffect(() => { (async () => {
    const [e, p] = await Promise.all([
      supabase.from('entries').select('*,photos(path)').order('happened_on', { ascending: false }),
      supabase.from('photos').select('path,taken_on,created_at').order('taken_on', { ascending: false }),
    ])
    setEntries(e.data || []); setPhotos(p.data || [])
    const paths = [...(e.data || []).map(x => x.photos?.[0]?.path), ...(p.data || []).map(x => x.path)].filter(Boolean)
    setUrls(await photoUrls([...new Set(paths)]))
  })() }, [])

  const list = entries.filter(x => x.kind === (tab === 'dates' ? 'date' : 'memory'))
  const today = new Date().toISOString().slice(5, 10)
  const byYear = {}
  photos.filter(p => (p.taken_on || p.created_at.slice(0, 10)).slice(5) === today)
    .forEach(p => { const y = (p.taken_on || p.created_at).slice(0, 4); (byYear[y] ||= []).push(p) })

  return (
    <div className="page">
      <header className="hd"><h1>{tab === 'photos' ? 'This day' : 'Journal'}</h1>
        <small>{tab === 'photos' ? fmt(new Date().toISOString().slice(0, 10), { day: 'numeric', month: 'long' }) + ' · across the years'
          : `${entries.filter(x => x.kind === 'date').length} dates · ${entries.filter(x => x.kind === 'memory').length} memories`}</small></header>
      <div className="tabs">{['dates', 'memories', 'photos'].map(t =>
        <button key={t} className={t === tab ? 'on' : ''} onClick={() => setParams({ tab: t })}>{t}</button>)}</div>
      {tab !== 'photos' && (list.length ? list.map(x => (
        <article key={x.id} className="ent">
          {urls[x.photos?.[0]?.path] && <img src={urls[x.photos[0].path]} alt="" />}
          <div className="b"><h4>{x.title}</h4>
            <div className="m"><span>{fmt(x.happened_on)}{x.place ? ` · ${x.place}` : ''}</span><b>{stars(x.rating)}</b></div>
            {(x.cost || x.photos?.length > 1) && <div className="m"><span>{x.photos?.length > 1 ? `${x.photos.length} photos` : ''}</span><span>{x.cost ? `$${x.cost}` : ''}</span></div>}
            {x.notes && <p className="notes">{x.notes}</p>}</div>
        </article>)) : <p className="emptyline">Nothing here yet. Tap + to add your first {tab === 'dates' ? 'date' : 'memory'}.</p>)}
      {tab === 'photos' && (Object.keys(byYear).length ? Object.keys(byYear).sort().reverse().map(y => (
        <section key={y} className="yrw"><div className="y"><b>{y}</b><span>{new Date().getFullYear() - y ? `${new Date().getFullYear() - y} yr ago` : 'Today'}</span></div>
          <div className="ps">{byYear[y].map(p => <img key={p.path} src={urls[p.path]} alt="" />)}</div></section>))
        : <p className="emptyline">No photos from this day yet. Each year you add more, this page fills up.</p>)}
    </div>
  )
}
