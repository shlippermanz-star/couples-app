import { useEffect, useRef, useState } from 'react'

// Number that rolls up from 0 when it first appears.
export function CountUp({ to, pad = 0, ms = 1400 }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (to == null) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(to); return }
    let raf, t0
    const step = t => { t0 ??= t; const p = Math.min(1, (t - t0) / ms); setN(Math.round(to * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(step) }
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf)
  }, [to, ms])
  return <>{to == null ? '—' : String(n).padStart(pad, '0')}</>
}

// The brass "seal" that stamps in after something is saved.
export function Seal({ text, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 1700); return () => clearTimeout(t) }, [onDone])
  return <div className="seal-wrap" role="status"><div className="seal"><span>S·A</span></div><p>{text}</p></div>
}

// Swipeable photo strip with dots, used in the memory view.
export function Carousel({ urls }) {
  const ref = useRef(), [i, setI] = useState(0)
  if (!urls.length) return null
  return <div className="carousel">
    <div className="track" ref={ref} onScroll={e => setI(Math.round(e.target.scrollLeft / e.target.clientWidth))}>
      {urls.map(u => <img key={u} src={u} alt="" />)}</div>
    {urls.length > 1 && <div className="dots">{urls.map((u, k) => <i key={u} className={k === i ? 'on' : ''} />)}</div>}
  </div>
}

export function Confirm({ text, yes, onYes, onNo }) {
  return <div className="sheet-bg" onClick={onNo}><div className="sheet confirm" onClick={e => e.stopPropagation()}>
    <p>{text}</p><div className="two"><button className="btn ghost" onClick={onNo}>Cancel</button><button className="btn danger" onClick={onYes}>{yes}</button></div></div></div>
}
