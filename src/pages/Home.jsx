import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, photoUrls } from '../lib/supabase'
import { fmt, daysSince } from '../lib/format'

export default function Home() {
  const [d, setD] = useState(null)
  useEffect(() => { (async () => {
    const [s, e, p, b] = await Promise.all([
      supabase.from('settings').select('*').single(),
      supabase.from('entries').select('id,title,happened_on,photos(path)').order('happened_on', { ascending: false }).limit(1),
      supabase.from('photos').select('path,taken_on,lat'),
      supabase.from('bucket_items').select('title,done_on').order('created_at'),
    ])
    const photos = p.data || [], latest = e.data?.[0]
    const today = new Date().toISOString().slice(5, 10), year = new Date().getFullYear()
    const throwback = photos.find(x => x.taken_on?.slice(5) === today && +x.taken_on.slice(0, 4) < year)
    const urls = await photoUrls([latest?.photos?.[0]?.path, throwback?.path].filter(Boolean))
    setD({ settings: s.data, latest, throwback, urls, placed: photos.filter(x => x.lat).length, bucket: b.data || [] })
  })() }, [])
  if (!d) return <div className="page" />
  const { settings, latest, throwback, urls, bucket } = d
  const done = bucket.filter(x => x.done_on).length, next = bucket.find(x => !x.done_on)
  const days = daysSince(settings?.together_since)
  return (
    <div className="page">
      <div className="crest"><div className="mono">{settings?.app_title || 'S · A'}</div>
        <small>{settings?.together_since ? `Est. ${fmt(settings.together_since, { day: 'numeric', month: 'long', year: 'numeric' })}` : 'Set your start date in Plans'}</small></div>
      <div className="bento">
        {latest ? <Link to="/journal" className="c ph s2 r2">{urls[latest.photos?.[0]?.path] && <img src={urls[latest.photos[0].path]} alt="" />}
          <div className="t"><small>Latest · {fmt(latest.happened_on)}</small><h4 className="lg">{latest.title}</h4></div></Link>
          : <div className="c s2 r2 empty"><h4>Your first memory goes here</h4><small>Tap + below to add a date or a memory</small></div>}
        <div className="c"><div className="num">{days ?? '—'}</div><small>Days</small></div>
        <div className="c"><div className="num">{String(d.placed).padStart(2, '0')}</div><small>Photos on the map</small></div>
        <Link to="/atlas" className="c r2 mapc"><div className="dotland" /><h4 className="corner">Atlas</h4></Link>
        {throwback ? <Link to="/journal?tab=photos" className="c ph r2"><img src={urls[throwback.path]} alt="" />
          <div className="t"><small>This day, {throwback.taken_on.slice(0, 4)}</small><h4>A throwback</h4></div></Link>
          : <div className="c r2 empty"><h4>This day</h4><small>Photos from today in past years will appear here</small></div>}
        <Link to="/plans" className="c s2"><h4>Bucket list</h4><div className="rule" />
          <small>{done} of {bucket.length}{next ? ` · Next: ${next.title}` : ''}</small></Link>
      </div>
    </div>
  )
}
