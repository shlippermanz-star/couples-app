import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { fmt, localDay, stars } from '../lib/format'
import { useApp } from '../App'

const WD = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const pad = n => String(n).padStart(2, '0')

// Month grid: photo days show the photo, date/memory days a brass mark, countdowns a ring.
export default function Calendar({ entries, photos, urls, day }) {
  const { openEntry, openAdd, version } = useApp()
  const today = localDay()
  const [ym, setYm] = useState(today.slice(0, 7)), [sel, setSel] = useState(today), [cds, setCds] = useState([]), [dir, setDir] = useState(0)
  useEffect(() => { supabase.from('countdowns').select('*').then(r => setCds(r.data || [])) }, [version])

  const [y, m] = ym.split('-').map(Number)
  const first = (new Date(y, m - 1, 1).getDay() + 6) % 7, len = new Date(y, m, 0).getDate()
  const cells = [...Array(first).fill(null), ...Array.from({ length: len }, (_, i) => `${ym}-${pad(i + 1)}`)]
  const byDay = {}
  entries.forEach(e => (byDay[e.happened_on] ||= { e: [], p: [], c: [] }).e.push(e))
  photos.forEach(p => (byDay[day(p)] ||= { e: [], p: [], c: [] }).p.push(p))
  cds.forEach(c => (byDay[c.on_date] ||= { e: [], p: [], c: [] }).c.push(c))
  const go = d => { const t = new Date(y, m - 1 + d, 1); setDir(d); setYm(`${t.getFullYear()}-${pad(t.getMonth() + 1)}`) }
  const count = Object.keys(byDay).filter(k => k.startsWith(ym) && (byDay[k].e.length || byDay[k].p.length)).length
  const s = byDay[sel]

  let x0 = null
  return (
    <div className="cal" onTouchStart={e => { x0 = e.touches[0].clientX }} onTouchEnd={e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1); x0 = null }}>
      <div className="cal-hd">
        <button className="icon" aria-label="Previous month" onClick={() => go(-1)}>‹</button>
        <div><h3>{fmt(ym + '-01', { month: 'long', year: 'numeric' })}</h3><small>{count ? `${count} day${count > 1 ? 's' : ''} together` : 'Nothing marked yet'}</small></div>
        <button className="icon" aria-label="Next month" onClick={() => go(1)}>›</button>
      </div>
      <div className="cal-wd">{WD.map((w, i) => <span key={i}>{w}</span>)}</div>
      <div className="cal-grid" key={ym} style={{ '--dir': dir }}>
        {cells.map((d, i) => {
          if (!d) return <span key={i} />
          const b = byDay[d], ph = b?.p[0] || b?.e.find(e => e.photos?.length)?.photos[0]
          return <button key={d} className={'cd' + (d === today ? ' today' : '') + (d === sel ? ' sel' : '') + (b?.c.length ? ' ring' : '') + (d > today ? ' future' : '')}
            onClick={() => setSel(d)} aria-label={fmt(d, { day: 'numeric', month: 'long' })}>
            {ph && urls[ph.path] && <img src={urls[ph.path]} alt="" loading="lazy" />}
            <i>{+d.slice(8)}</i>
            {b?.e.length > 0 && <em className={b.e.some(e => e.kind === 'date') ? 'date' : 'mem'} />}
          </button>
        })}
      </div>
      {ym !== today.slice(0, 7) && <button className="cal-today" onClick={() => { setDir(ym < today ? 1 : -1); setYm(today.slice(0, 7)); setSel(today) }}>Back to today</button>}

      <div className="cal-day" key={sel}>
        <div className="sec">{fmt(sel, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>
        {s?.c.map(c => <div key={c.id} className="cal-cd"><span>{c.title}</span><small>{sel >= today ? 'Counting down' : 'Counted down'}</small></div>)}
        {s?.e.map(e => <button key={e.id} className="ent slim" onClick={() => openEntry(e.id)}>
          <div className="b"><h4>{e.title}</h4><div className="m"><span>{e.kind === 'date' ? 'Date' : 'Memory'}{e.place ? ` · ${e.place}` : ''}</span><b>{stars(e.rating)}</b></div></div></button>)}
        {s?.p.length > 0 && !s.e.length && <div className="ps">{s.p.map(p => <img key={p.path} src={urls[p.path]} alt="" />)}</div>}
        {!s?.e.length && !s?.c.length && !s?.p.length && (sel <= today
          ? <button className="emptyline" onClick={() => openAdd({ kind: 'memory', day: sel })}>Nothing on this day. <u>Add a memory for it</u></button>
          : <button className="emptyline" onClick={() => openAdd({ kind: 'countdown', day: sel })}>Still ahead. <u>Count down to it</u></button>)}
      </div>
    </div>
  )
}
