import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase, photoUrls } from '../lib/supabase'
import { fmt, stars, todayMD, localDay } from '../lib/format'
import { useApp } from '../App'
import Calendar from '../components/Calendar'

export default function Journal() {
  const { openEntry, openAdd, version } = useApp()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'dates'
  const [q, setQ] = useState(''), [entries, setEntries] = useState([]), [photos, setPhotos] = useState([]), [urls, setUrls] = useState({}), [big, setBig] = useState(null)
  useEffect(() => { (async () => {
    const [e, p] = await Promise.all([
      supabase.from('entries').select('*,photos(path)').order('happened_on', { ascending: false }),
      supabase.from('photos').select('path,taken_on,created_at,entry_id').order('taken_on', { ascending: false }),
    ])
    setEntries(e.data || []); setPhotos(p.data || [])
    setUrls(await photoUrls([...(e.data || []).map(x => x.photos?.[0]?.path), ...(p.data || []).map(x => x.path)]))
  })() }, [version])

  const kind = tab === 'dates' ? 'date' : 'memory'
  const term = q.trim().toLowerCase()
  const list = entries.filter(x => x.kind === kind && (!term || [x.title, x.place, x.notes].some(v => v?.toLowerCase().includes(term))))
  const day = p => (p.taken_on || p.created_at).slice(0, 10)
  const year = new Date().getFullYear()
  const byYear = {}; photos.filter(p => day(p).slice(5) === todayMD()).forEach(p => (byYear[day(p).slice(0, 4)] ||= []).push(p))
  const byMonth = {}; photos.forEach(p => (byMonth[day(p).slice(0, 7)] ||= []).push(p))
  let lastMonth = ''

  return (
    <div className="page">
      <header className="hd"><h1>{tab === 'photos' ? 'This day' : tab === 'calendar' ? 'Calendar' : 'Journal'}</h1>
        <small>{tab === 'calendar' ? 'Every day we marked, month by month' : tab === 'photos' ? `${fmt(localDay(), { day: 'numeric', month: 'long' })} · across the years`
          : `${entries.filter(x => x.kind === 'date').length} dates · ${entries.filter(x => x.kind === 'memory').length} memories`}</small></header>
      <div className="tabs">{['dates', 'memories', 'photos', 'calendar'].map(t =>
        <button key={t} className={t === tab ? 'on' : ''} onClick={() => setParams({ tab: t })}>{t}</button>)}</div>

      {tab === 'calendar' && <Calendar entries={entries} photos={photos} urls={urls} day={day} />}
      {(tab === 'dates' || tab === 'memories') && entries.length > 3 && <input className="search" type="search" placeholder={`Search ${tab}`} value={q} onChange={e => setQ(e.target.value)} />}
      {(tab === 'dates' || tab === 'memories') && <div className="stagger" key={tab}>{list.length ? list.map(x => {
        const m = x.happened_on.slice(0, 7), head = m !== lastMonth; lastMonth = m
        return <div key={x.id}>{head && <div className="sec">{fmt(x.happened_on, { month: 'long', year: 'numeric' })}</div>}
          <button className="ent" onClick={() => openEntry(x.id)}>
            {urls[x.photos?.[0]?.path] && <div className="ei"><img src={urls[x.photos[0].path]} alt="" />{x.photos.length > 1 && <span className="count">{x.photos.length}</span>}</div>}
            <div className="b"><h4>{x.title}</h4>
              <div className="m"><span>{fmt(x.happened_on)}{x.place ? ` · ${x.place}` : ''}</span><b>{stars(x.rating)}</b></div>
              {x.notes && <p className="notes clamp">{x.notes}</p>}</div>
          </button></div>
      }) : term ? <p className="emptyline">Nothing matches “{q}”.</p> : <button className="emptyline big" onClick={() => openAdd({ kind })}>No {tab} yet. <u>Add your first {kind}</u></button>}</div>}

      {tab === 'photos' && <>
        {Object.keys(byYear).length ? Object.keys(byYear).sort().reverse().map(y => (
          <section key={y} className="yrw"><div className="y"><b>{y}</b><span>{year - y ? `${year - y} year${year - y > 1 ? 's' : ''} ago` : 'Today'}</span></div>
            <div className="fan">{byYear[y].map((p, k) => <button key={p.path} style={{ '--k': k }} onClick={() => setBig(p)}><img src={urls[p.path]} alt="" /></button>)}</div></section>))
          : <p className="emptyline">No photos from this day yet. Every year you add more, this page fills up.</p>}
        {photos.length > 0 && <><div className="sec spaced">All photos</div>
          {Object.keys(byMonth).sort().reverse().map(m => <section key={m}><div className="mh">{fmt(m + '-01', { month: 'long', year: 'numeric' })}</div>
            <div className="ps">{byMonth[m].map(p => <button key={p.path} onClick={() => setBig(p)}><img src={urls[p.path]} alt="" loading="lazy" /></button>)}</div></section>)}</>}
      </>}
      {big && <div className="lightbox" onClick={() => setBig(null)}><img src={urls[big.path]} alt="" />
        <div className="lb-bar"><small>{fmt(day(big), { day: 'numeric', month: 'long', year: 'numeric' })}</small>
          {big.entry_id && <button className="btn ghost sm" onClick={e => { e.stopPropagation(); setBig(null); openEntry(big.entry_id) }}>Open the memory</button>}</div></div>}
    </div>
  )
}
