import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { fmt } from '../lib/format'

export const CATEGORIES = ['Travel', 'Food', 'Adventure', 'Cozy', 'Learn']

export default function Plans() {
  const [tab, setTab] = useState('bucket'), [cat, setCat] = useState('All')
  const [items, setItems] = useState([]), [goals, setGoals] = useState([]), [settings, setSettings] = useState({})
  const load = async () => {
    const [b, g, s] = await Promise.all([
      supabase.from('bucket_items').select('*').order('created_at'),
      supabase.from('goals').select('*').order('created_at'),
      supabase.from('settings').select('*').single()])
    setItems(b.data || []); setGoals(g.data || []); setSettings(s.data || {})
  }
  useEffect(() => { load() }, [])
  const toggle = async it => { await supabase.from('bucket_items').update({ done_on: it.done_on ? null : new Date().toISOString().slice(0, 10) }).eq('id', it.id); load() }
  const bump = async (g, by) => { await supabase.from('goals').update({ current_value: Math.max(0, +g.current_value + by) }).eq('id', g.id); load() }
  const saveSettings = async patch => { await supabase.from('settings').update(patch).eq('id', 1); load() }

  const shown = items.filter(i => cat === 'All' || i.category === cat)
  const groups = [...new Set(shown.map(i => i.category))]
  return (
    <div className="page">
      <header className="hd"><h1>Plans</h1><small>{items.filter(i => i.done_on).length} of {items.length} complete · {goals.length} goals</small></header>
      <div className="tabs">{[['bucket', 'Bucket list'], ['goals', 'Goals'], ['us', 'Us']].map(([k, l]) =>
        <button key={k} className={k === tab ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === 'bucket' && <>
        <div className="chips">{['All', ...CATEGORIES].map(c => <button key={c} className={c === cat ? 'on' : ''} onClick={() => setCat(c)}>{c}</button>)}</div>
        {!items.length && <p className="emptyline">Tap + to add the first thing you want to do together.</p>}
        {groups.map(g => <section key={g}><div className="sec">{g}</div>
          {shown.filter(i => i.category === g).map(i => (
            <div key={i.id} className={'bl' + (i.done_on ? ' dn' : '')}>
              <button className="ck" aria-label={i.done_on ? 'Mark not done' : 'Mark done'} onClick={() => toggle(i)} />
              <div><h5>{i.title}</h5><small>{i.done_on ? `Done ${fmt(i.done_on)}` : i.target || ''}</small></div>
            </div>))}</section>)}
      </>}
      {tab === 'goals' && <>
        {!goals.length && <p className="emptyline">Tap + to set a goal, like saving for a trip.</p>}
        {goals.map(g => (
          <div key={g.id} className="gl"><div className="r"><h5>{g.title}</h5>
            <span>{g.unit === '$' ? `$${(+g.current_value).toLocaleString()} / $${(+g.target_value).toLocaleString()}` : `${g.current_value} / ${g.target_value}${g.unit ? ' ' + g.unit : ''}`}</span></div>
            <div className="tr"><i style={{ width: Math.min(100, g.current_value / g.target_value * 100) + '%' }} /></div>
            <div className="steps"><button onClick={() => bump(g, -1)}>−</button><button onClick={() => bump(g, 1)}>+1</button>
              {g.unit === '$' && <button onClick={() => bump(g, 100)}>+$100</button>}</div></div>))}
      </>}
      {tab === 'us' && <div className="form">
        <label>Together since<input type="date" defaultValue={settings.together_since || ''} onBlur={e => saveSettings({ together_since: e.target.value || null })} /></label>
        <label>Title on the home screen<input defaultValue={settings.app_title || ''} onBlur={e => saveSettings({ app_title: e.target.value })} /></label>
        <button className="btn ghost" onClick={() => supabase.auth.signOut()}>Sign out</button>
      </div>}
    </div>
  )
}
