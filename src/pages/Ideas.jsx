import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { IDEAS, KINDS, BUDGETS, TIMES, TODO_KIND, season } from '../lib/ideas'
import { useApp } from '../App'

const LV = ['Love', 'OK', 'Skip']
const DEFAULT = { ratings: {}, budget: ['$', '$$'], time: ['Evening', 'Half day'], seasonal: true, todo: true, hidden: [], custom: [] }

// Date ideas: each of you marks every kind of date Love, OK or Skip. A Skip from either of you
// leaves that kind out. Love counts three times as much as OK. Then spin.
export default function Ideas() {
  const { me, openAdd, changed, version } = useApp()
  const [prefs, setPrefs] = useState(null), [members, setMembers] = useState([]), [todo, setTodo] = useState([])
  const [shown, setShown] = useState(null), [landed, setLanded] = useState(false), [spinning, setSpinning] = useState(false), [adding, setAdding] = useState(false)
  const timer = useRef()
  useEffect(() => { (async () => {
    const [s, m, b] = await Promise.all([supabase.from('settings').select('*').single(), supabase.from('members').select('*'), supabase.from('bucket_items').select('id,title,category,done_on')])
    setPrefs({ ...DEFAULT, ...(s.data?.idea_prefs || {}) }); setMembers((m.data || []).sort((a, b) => (a.user_id === me ? -1 : b.user_id === me ? 1 : 0))); setTodo((b.data || []).filter(x => !x.done_on))
  })() }, [version, me])
  useEffect(() => () => clearTimeout(timer.current), [])
  if (!prefs) return <div className="page" />

  // Both of you share one set of preferences, saved for the couple.
  const save = async p => { setPrefs(p); await supabase.from('settings').update({ idea_prefs: p }).eq('id', 1) }
  const rate = (uid, k) => { const r = prefs.ratings[uid]?.[k] ?? 1; save({ ...prefs, ratings: { ...prefs.ratings, [uid]: { ...prefs.ratings[uid], [k]: (r + 1) % 3 } } }) }
  const toggle = (key, v) => save({ ...prefs, [key]: prefs[key].includes(v) ? prefs[key].filter(x => x !== v) : [...prefs[key], v] })
  const weight = k => { const r = members.map(m => prefs.ratings[m.user_id]?.[k] ?? 1); return r.includes(2) ? 0 : r.reduce((a, x) => a + (x === 0 ? 3 : 1), 0) }

  const now = season()
  const all = [...IDEAS.map(([t, k, b, ti, se]) => ({ t, k, b, ti, se })), ...prefs.custom.map(([t, k, b, ti]) => ({ t, k, b, ti, se: '', own: true })),
    ...(prefs.todo ? todo.map(x => ({ t: x.title, k: TODO_KIND[x.category] || 'Trips', b: '', ti: '', se: '', todo: x.id })) : [])]
  const pool = all.filter(x => weight(x.k) > 0 && !prefs.hidden.includes(x.t) && (x.todo || ((!prefs.budget.length || prefs.budget.includes(x.b)) && (!prefs.time.length || prefs.time.includes(x.ti)) && (!prefs.seasonal || !x.se || x.se === now))))

  const spin = () => {
    if (!pool.length) { setShown(null); setLanded(true); return }
    const bag = pool.flatMap(x => Array(weight(x.k)).fill(x)), pick = bag[Math.floor(Math.random() * bag.length)]
    const fast = matchMedia('(prefers-reduced-motion: reduce)').matches, total = fast ? 0 : 18
    let n = 0; setSpinning(true); setLanded(false)
    const tick = () => { if (n < total) { setShown(pool[Math.floor(Math.random() * pool.length)]); n++; timer.current = setTimeout(tick, 40 + Math.pow(n / total, 3) * 280) }
      else { setShown(pick); setLanded(true); setSpinning(false); navigator.vibrate?.(20) } }
    tick()
  }
  const toTodo = async () => { const cat = Object.entries(TODO_KIND).find(([, v]) => v === shown.k)?.[0] || 'Adventure'
    await supabase.from('bucket_items').insert({ title: shown.t, category: cat }); changed('Added to To do') }
  const notUs = () => { save({ ...prefs, hidden: [...prefs.hidden, shown.t] }); setShown(null); setLanded(false) }
  const addOwn = e => { e.preventDefault(); const f = new FormData(e.target); const t = f.get('t').trim(); if (!t) return
    save({ ...prefs, custom: [...prefs.custom, [t, f.get('k'), f.get('b'), f.get('ti')]] }); setAdding(false); changed('Idea added') }

  return (
    <div className="page ideas">
      <h1>Date ideas</h1>
      <small className="sub">Tell it what you both like, then spin. {pool.length} idea{pool.length === 1 ? '' : 's'} in the mix.</small>
      <div className={'card block pick' + (landed ? ' landed' : '') + (spinning ? ' spinning' : '')} aria-live="polite">
        <small>{landed && shown ? 'Your next date' : spinning ? 'Choosing…' : 'Tonight’s pick'}</small>
        <h2>{shown ? shown.t : landed ? 'Nothing fits yet' : 'Tap Spin'}</h2>
        <small>{shown ? [shown.todo ? 'From your To do list' : shown.k, shown.b, shown.ti].filter(Boolean).join(' · ') : landed ? 'Loosen a filter, or mark more kinds OK.' : 'Picks from kinds you both marked Love or OK'}</small>
      </div>
      <div className="two"><button className="btn" onClick={spin} disabled={spinning}>{shown && landed ? 'Spin again' : 'Spin'}</button>
        {landed && shown && !shown.todo && <button className="btn soft" onClick={toTodo}>Add to To do</button>}</div>
      {landed && shown && <div className="pick-acts">
        <button className="link" onClick={() => openAdd({ kind: 'countdown', title: shown.t })}>Put it on the calendar</button>
        {!shown.todo && <button className="link" onClick={notUs}>Not for us, never show it</button>}</div>}

      <table className="mx">
        <thead><tr><th /><th>{members[0]?.display_name || 'You'}</th><th>{members[1]?.display_name || 'Them'}</th></tr></thead>
        <tbody>{KINDS.map(k => <tr key={k} className={weight(k) ? '' : 'off'}><td>{k}</td>{members.slice(0, 2).map(m => { const r = prefs.ratings[m.user_id]?.[k] ?? 1
          return <td key={m.user_id}><button className={'cell v' + r} onClick={() => rate(m.user_id, k)} aria-label={`${m.display_name || 'Partner'}: ${k} is ${LV[r]}`}>{LV[r]}</button></td> })}</tr>)}</tbody>
      </table>
      <small className="hint">Tap a box to switch between Love, OK and Skip. Either of you can change either column.</small>
      <div className="mh">Budget and time</div>
      <div className="chips wrap">{BUDGETS.map(b => <button key={b} className={prefs.budget.includes(b) ? 'on' : ''} onClick={() => toggle('budget', b)}>{b}</button>)}
        <span className="gap" />{TIMES.map(t => <button key={t} className={prefs.time.includes(t) ? 'on' : ''} onClick={() => toggle('time', t)}>{t}</button>)}</div>
      <div className="chips wrap">
        <button className={prefs.seasonal ? 'on' : ''} onClick={() => save({ ...prefs, seasonal: !prefs.seasonal })}>Fits the season</button>
        <button className={prefs.todo ? 'on' : ''} onClick={() => save({ ...prefs, todo: !prefs.todo })}>Include our To do list</button></div>
      {adding ? <form className="form" onSubmit={addOwn}>
        <label>Your idea<input name="t" placeholder="Like: karaoke at that place downtown" autoFocus /></label>
        <div className="two"><label>Kind<select name="k">{KINDS.map(k => <option key={k}>{k}</option>)}</select></label>
          <label>Budget<select name="b">{BUDGETS.map(k => <option key={k}>{k}</option>)}</select></label>
          <label>Time<select name="ti">{TIMES.map(k => <option key={k}>{k}</option>)}</select></label></div>
        <div className="two"><button type="button" className="btn ghost" onClick={() => setAdding(false)}>Cancel</button><button className="btn">Add idea</button></div>
      </form> : <button className="link" onClick={() => setAdding(true)}>+ Add your own idea</button>}
      {prefs.hidden.length > 0 && <button className="link" onClick={() => save({ ...prefs, hidden: [] })}>Bring back {prefs.hidden.length} hidden idea{prefs.hidden.length > 1 ? 's' : ''}</button>}
    </div>
  )
}
