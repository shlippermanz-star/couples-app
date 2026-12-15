import { useEffect, useState } from 'react'

// Spins through your unfinished bucket list ideas and lands on one for your next date.
export default function Roulette({ items, onClose, onPick }) {
  const [i, setI] = useState(0), [done, setDone] = useState(false)
  useEffect(() => {
    if (!items.length) return
    const final = Math.floor(Math.random() * items.length) + items.length * 3
    let n = 0, t
    const tick = () => { n++; setI(n % items.length); if (n >= final) return setDone(true); t = setTimeout(tick, 40 + Math.pow(n / final, 3) * 380) }
    t = setTimeout(tick, 60); return () => clearTimeout(t)
  }, [items])
  const it = items[i]
  return (
    <div className="sheet-bg center-bg" onClick={onClose}>
      <div className="roulette" onClick={e => e.stopPropagation()}>
        <small>{done ? 'Your next date' : 'Choosing…'}</small>
        {items.length ? <div className={'slot' + (done ? ' landed' : '')} key={done ? 'd' : i}><h2>{it.title}</h2><small>{it.category}{it.target ? ` · ${it.target}` : ''}</small></div>
          : <p className="notes">Add some ideas to your bucket list first, then spin.</p>}
        {done && <div className="two"><button className="btn ghost" onClick={onClose}>Close</button><button className="btn" onClick={() => onPick(it)}>Count it down</button></div>}
      </div>
    </div>
  )
}
