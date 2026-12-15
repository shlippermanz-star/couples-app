import { useEffect, useState } from 'react'
import { supabase, photoUrls } from '../lib/supabase'
import { fmt } from '../lib/format'

// "Our year": a tap-through story of the year, like a wrapped recap.
export default function Recap({ year, onClose }) {
  const [slides, setSlides] = useState(null), [i, setI] = useState(0)
  useEffect(() => { (async () => {
    const from = `${year}-01-01`, to = `${year}-12-31`
    const [e, p, b] = await Promise.all([
      supabase.from('entries').select('*,photos(path)').order('happened_on'),
      supabase.from('photos').select('path,taken_on,lat'),
      supabase.from('bucket_items').select('title,done_on')])
    const ents = (e.data || []).filter(x => x.happened_on >= from && x.happened_on <= to)
    const ph = (p.data || []).filter(x => x.taken_on >= from && x.taken_on <= to)
    const done = (b.data || []).filter(x => x.done_on >= from && x.done_on <= to)
    const dates = ents.filter(x => x.kind === 'date')
    const best = [...dates].sort((a, b) => (b.rating || 0) - (a.rating || 0))[0]
    const places = [...new Set(ents.map(x => x.place).filter(Boolean))]
    const byMonth = {}
    ents.forEach(x => { const m = x.happened_on.slice(5, 7); byMonth[m] = (byMonth[m] || 0) + 1 })
    const topMonth = Object.entries(byMonth).sort((a, b) => b[1] - a[1])[0]
    const spent = dates.reduce((s, x) => s + (+x.cost || 0), 0)
    const cover = ents.find(x => x.photos?.length)?.photos[0].path
    const bestImg = best?.photos?.[0]?.path
    const last = [...ents].reverse().find(x => x.photos?.length)?.photos[0].path
    const urls = await photoUrls([cover, bestImg, last].filter(Boolean))
    const s = [
      { img: urls[cover], kicker: 'Our year', big: String(year), line: 'Tap to relive it' },
      { kicker: 'This year we kept', big: String(ents.length), line: `moments: ${dates.length} date${dates.length === 1 ? '' : 's'} and ${ents.length - dates.length} memor${ents.length - dates.length === 1 ? 'y' : 'ies'}` },
      { kicker: 'And took', big: String(ph.length), line: 'photos together' }]
    if (places.length) s.push({ kicker: 'We went to', big: String(places.length), line: places.slice(0, 4).join(' · ') + (places.length > 4 ? ' and more' : '') })
    if (topMonth) s.push({ kicker: 'Our busiest month', big: fmt(`${year}-${topMonth[0]}-01`, { month: 'long' }), small: true, line: `${topMonth[1]} moments` })
    if (best) s.push({ img: urls[bestImg], kicker: 'Best rated date', big: best.title, small: true, line: `${'★'.repeat(best.rating || 0)} · ${fmt(best.happened_on, { day: 'numeric', month: 'long' })}` })
    if (done.length) s.push({ kicker: 'Ticked off the bucket list', big: String(done.length), line: done.slice(0, 3).map(x => x.title).join(' · ') })
    if (spent) s.push({ kicker: 'Spent on dates', big: `$${spent.toLocaleString()}`, small: true, line: 'Worth every cent' })
    s.push({ img: urls[last], kicker: `Here’s to ${year + 1}`, big: 'More of us', small: true, line: 'Tap to close' })
    setSlides(s)
  })() }, [year])

  // Slides move on by themselves after 5 seconds, like a story.
  useEffect(() => {
    if (!slides) return
    const t = setTimeout(() => setI(k => (k < slides.length - 1 ? k + 1 : k)), 5000)
    return () => clearTimeout(t)
  }, [i, slides])

  if (!slides) return <div className="recap" />
  const s = slides[i]
  const next = () => (i < slides.length - 1 ? setI(i + 1) : onClose())
  return (
    <div className="recap" onClick={next}>
      <div className="bars">{slides.map((_, k) => <i key={k} className={k < i ? 'done' : k === i ? 'now' : ''} />)}</div>
      <button className="x" aria-label="Close" onClick={e => { e.stopPropagation(); onClose() }}>×</button>
      {s.img && <img className="rbg" src={s.img} alt="" key={'img' + i} />}
      <div className="rslide" key={i}><small>{s.kicker}</small><h2 className={s.small ? 'sm' : ''}>{s.big}</h2><p>{s.line}</p></div>
      {i > 0 && <button className="rprev" aria-label="Back" onClick={e => { e.stopPropagation(); setI(i - 1) }} />}
    </div>
  )
}
