import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, photoUrls } from '../lib/supabase'
import { fmt, daysSince, nextMilestone, todayMD } from '../lib/format'
import { CountUp } from '../components/ui'
import { useApp } from '../App'

export default function Home() {
  const { openEntry, openAdd, version } = useApp()
  const [d, setD] = useState(null)
  useEffect(() => { (async () => {
    const [s, e, p, b] = await Promise.all([
      supabase.from('settings').select('*').single(),
      supabase.from('entries').select('id,title,happened_on,photos(path)').order('happened_on', { ascending: false }),
      supabase.from('photos').select('path,taken_on,lat,lng,entry_id'),
      supabase.from('bucket_items').select('title,done_on').order('created_at'),
    ])
    const photos = p.data || [], entries = e.data || []
    const year = String(new Date().getFullYear())
    const throwback = photos.find(x => x.taken_on?.slice(5) === todayMD() && x.taken_on.slice(0, 4) < year)
    const places = new Set(photos.filter(x => x.lat).map(x => `${x.lat.toFixed(0)},${x.lng.toFixed(0)}`)).size
    const urls = await photoUrls([entries[0]?.photos?.[0]?.path, throwback?.path].filter(Boolean))
    setD({ settings: s.data, entries, latest: entries[0], throwback, urls, places, bucket: b.data || [] })
  })() }, [version])
  if (!d) return <div className="page" />
  const { settings, latest, throwback, urls, bucket, entries } = d
  const done = bucket.filter(x => x.done_on).length, next = bucket.find(x => !x.done_on)
  const days = daysSince(settings?.together_since), ms = nextMilestone(days)
  const shuffle = () => { const pool = entries.filter(x => x.id !== latest?.id); const pick = pool[Math.floor(Math.random() * pool.length)] || latest; if (pick) openEntry(pick.id) }
  return (
    <div className="page">
      <div className="crest"><div className="mono">{settings?.app_title || 'S · A'}</div>
        <small>{settings?.together_since ? `Est. ${fmt(settings.together_since, { day: 'numeric', month: 'long', year: 'numeric' })}` : 'Set your start date in Plans → Us'}</small></div>
      <div className="bento stagger">
        {latest ? <button onClick={() => openEntry(latest.id)} className="c ph s2 r2 kb">{urls[latest.photos?.[0]?.path] && <img src={urls[latest.photos[0].path]} alt="" />}
          <div className="t"><small>Latest · {fmt(latest.happened_on)}</small><h4 className="lg">{latest.title}</h4></div></button>
          : <button className="c s2 r2 empty" onClick={() => openAdd({ kind: 'date' })}><h4>Your first memory goes here</h4><small>Tap to add a date or a memory</small></button>}
        <div className="c"><div className="num"><CountUp to={days} /></div><small>Days together</small></div>
        <div className="c"><div className="num"><CountUp to={entries.length} pad={2} ms={900} /></div><small>Moments kept</small></div>
        <Link to="/atlas" className="c r2 mapc"><div className="dotland" /><span className="blip" style={{ left: '30%', top: '38%' }} /><span className="blip" style={{ left: '62%', top: '30%', animationDelay: '.8s' }} /><span className="blip" style={{ left: '40%', top: '70%', animationDelay: '1.6s' }} />
          <div className="corner"><h4>Atlas</h4><small>{d.places} place{d.places === 1 ? '' : 's'}</small></div></Link>
        {throwback ? <button onClick={() => throwback.entry_id ? openEntry(throwback.entry_id) : null} className="c ph r2"><img src={urls[throwback.path]} alt="" />
          <div className="t"><small>This day, {throwback.taken_on.slice(0, 4)}</small><h4>{new Date().getFullYear() - throwback.taken_on.slice(0, 4)} year{new Date().getFullYear() - throwback.taken_on.slice(0, 4) > 1 ? 's' : ''} ago</h4></div></button>
          : <Link to="/journal?tab=photos" className="c r2 empty"><h4>This day</h4><small>Photos from today in past years show up here</small></Link>}
        <Link to="/plans" className="c s2"><div className="row-b"><h4>Someday</h4><span className="ring" style={{ '--p': bucket.length ? done / bucket.length : 0 }}><b>{done}/{bucket.length}</b></span></div><div className="rule" />
          <small>{next ? `Next: ${next.title}` : 'Add the things you want to do together'}</small></Link>
      </div>
      {ms && <p className="milestone">{ms.in === 0 ? `${ms.label} together today.` : `${ms.label} together in ${ms.in} day${ms.in > 1 ? 's' : ''}.`}</p>}
      {entries.length > 1 && <button className="shuffle" onClick={shuffle}><span>↻</span> Take us back to a random memory</button>}
    </div>
  )
}
