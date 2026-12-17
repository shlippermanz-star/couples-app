import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, photoUrls } from '../lib/supabase'
import { fmt, daysSince, nextMilestone, todayMD, localDay } from '../lib/format'
import { placedPhotos, cluster } from '../lib/places'
import { CountUp } from '../components/ui'
import Globe from '../components/Globe'
import { useApp } from '../App'
import Envelope from '../components/Envelope'
import Recap from '../components/Recap'

// The opening page: a dark block with your names, days together and the spinning globe,
// then this-day photo rings and small cards for what is next.
export default function Home() {
  const { openEntry, openAdd, version, me, changed } = useApp()
  const [recap, setRecap] = useState(false), [note, setNote] = useState(undefined)
  const [d, setD] = useState(null)
  useEffect(() => { (async () => {
    const [s, e, p, b, cd, nt, mb, placed] = await Promise.all([
      supabase.from('settings').select('*').single(),
      supabase.from('entries').select('id,title,happened_on,place,photos(path)').order('happened_on', { ascending: false }),
      supabase.from('photos').select('path,taken_on,created_at,entry_id'),
      supabase.from('bucket_items').select('id,title,category,target,done_on').order('created_at'),
      supabase.from('countdowns').select('*').gte('on_date', localDay()).order('on_date'),
      supabase.from('notes').select('*').is('opened_at', null).order('created_at'),
      supabase.from('members').select('*'),
      placedPhotos(),
    ])
    const photos = p.data || [], entries = e.data || []
    const year = String(new Date().getFullYear()), day = x => (x.taken_on || x.created_at || '').slice(0, 10)
    // One ring per past year that has photos from today's date.
    const byYear = {}
    photos.filter(x => day(x).slice(5) === todayMD() && day(x).slice(0, 4) < year).forEach(x => (byYear[day(x).slice(0, 4)] ||= x))
    const years = Object.keys(byYear).sort().reverse().slice(0, 4)
    const urls = await photoUrls([entries[0]?.photos?.[0]?.path, ...years.map(y => byYear[y].path)].filter(Boolean))
    const names = Object.fromEntries((mb.data || []).map(m => [m.user_id, m.display_name]))
    setNote(n => n === undefined ? (nt.data || []).find(x => x.from_user !== me) || null : n)
    setD({ names, members: mb.data || [], countdown: (cd.data || [])[0], settings: s.data, entries, latest: entries[0], years, byYear, urls, bucket: b.data || [], places: cluster(placed) })
  })() }, [version, me])
  const pins = useMemo(() => d?.places.map(p => ({ lat: p.lat, lng: p.lng })) || [], [d])
  if (!d) return <div className="page home" />
  const { settings, latest, urls, bucket, entries, members } = d
  const done = bucket.filter(x => x.done_on).length, next = bucket.find(x => !x.done_on)
  const days = daysSince(settings?.together_since), ms = nextMilestone(days)
  const who = members.map(m => m.display_name).filter(Boolean)
  const title = who.length === 2 ? `${who[0]} & ${who[1]}` : settings?.app_title || 'Us'
  const shuffle = () => { const pool = entries.filter(x => x.id !== latest?.id); const pick = pool[Math.floor(Math.random() * pool.length)] || latest; if (pick) openEntry(pick.id) }
  const cdDays = d.countdown && Math.round((new Date(d.countdown.on_date + 'T00:00:00') - new Date(localDay() + 'T00:00:00')) / 864e5)
  return (
    <div className="page home">
      <section className="hero">
        <Link to="/travel" className="hero-globe" aria-label="Open Travel"><Globe places={pins} size={340} dark route={false} speed={0.15} /></Link>
        <div className="hero-txt">
          <small>{new Date().toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' })}</small>
          <h1 className="hero-names">{title.replace(' & ', ' &\n')}</h1>
          {days != null ? <><div className="hero-num"><CountUp to={days} /></div><p className="hero-lbl">days together</p></>
            : <Link to="/us" className="hero-lbl u">Add the day you got together</Link>}
        </div>
      </section>

      <div className="rings stagger">
        {d.years.map(y => <Link key={y} to={`/thisday?y=${y}`} className="ringlink"><span className="pring"><img src={urls[d.byYear[y].path]} alt="" /></span><b>{y}</b></Link>)}
        <Link to="/thisday" className="ringlink"><span className="pring empty">{d.years.length ? '›' : '+'}</span><b>{d.years.length ? 'All' : 'This day'}</b></Link>
      </div>
      <small className="rings-cap">{d.years.length ? 'This day in past years. Tap a year.' : 'Photos from today in past years will show up here.'}</small>

      <div className="duo stagger">
        {d.countdown ? <button className="card" onClick={() => openAdd({ kind: 'countdown' })}><small>Next up</small><div className="big"><CountUp to={cdDays} ms={900} /></div><span>days to {d.countdown.title}</span></button>
          : <button className="card" onClick={() => openAdd({ kind: 'countdown' })}><small>Next up</small><div className="big">+</div><span>Start a countdown</span></button>}
        <Link to="/todo" className="card soft"><small>To do</small><div className="big">{done}/{bucket.length}</div><span>{next ? next.title : 'Add things to do together'}</span></Link>
      </div>

      {latest ? <button className="card latest" onClick={() => openEntry(latest.id)}>
        {urls[latest.photos?.[0]?.path] ? <img src={urls[latest.photos[0].path]} alt="" /> : <span className="noph" />}
        <div><small>Latest · {fmt(latest.happened_on)}</small><h4>{latest.title}</h4></div></button>
        : <button className="card latest empty" onClick={() => openAdd({ kind: 'date' })}><span className="noph">+</span><div><small>Your first memory</small><h4>Add a date or a memory</h4></div></button>}

      {ms && days != null && <p className="milestone">{ms.in === 0 ? `${ms.label} together today.` : `${ms.label} together in ${ms.in} day${ms.in > 1 ? 's' : ''}.`}</p>}
      <div className="actions">
        {entries.length > 1 && <button className="shuffle" onClick={shuffle}><span>↻</span> Take us back</button>}
        <Link className="shuffle" to="/ideas"><span>✦</span> Spin for a date</Link>
        <button className="shuffle" onClick={() => openAdd({ kind: 'note' })}><span>✉</span> Leave a note</button>
      </div>
      {entries.length > 0 && <button className="yearbtn" onClick={() => setRecap(true)}><small>Tap to play</small>Our {new Date().getFullYear()}</button>}
      {recap && <Recap year={new Date().getFullYear()} onClose={() => setRecap(false)} />}
      {note && <Envelope note={note} from={d.names[note.from_user] || 'them'} onDone={() => { setNote(null); changed() }} />}
    </div>
  )
}
