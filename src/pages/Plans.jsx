import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { fmt, CATEGORIES, localDay } from '../lib/format'
import { useApp } from '../App'
import { Confirm } from '../components/ui'
import { pushState, turnOnPush } from '../lib/push'
import { Link } from 'react-router-dom'
import ThemePicker from '../components/ThemePicker'

// To do (bucket list), Goals and Us share this file; the menu opens each one as its own page.
export default function Plans({ tab = 'bucket' }) {
  const { openAdd, openEntry, changed, version, me } = useApp()
  const [cat, setCat] = useState('All')
  const [items, setItems] = useState([]), [goals, setGoals] = useState([]), [settings, setSettings] = useState({}), [members, setMembers] = useState([]), [notes, setNotes] = useState([])
  const [push, setPush] = useState(() => pushState()), [burst, setBurst] = useState(null), [prompt, setPrompt] = useState(null), [del, setDel] = useState(null)
  const load = async () => {
    const [b, g, s, m, n] = await Promise.all([
      supabase.from('bucket_items').select('*').order('created_at'),
      supabase.from('goals').select('*').order('created_at'),
      supabase.from('settings').select('*').single(),
      supabase.from('members').select('*'),
      supabase.from('notes').select('*').order('created_at', { ascending: false })])
    setItems(b.data || []); setGoals(g.data || []); setSettings(s.data || {}); setMembers(m.data || []); setNotes(n.data || [])
  }
  useEffect(() => { load() }, [version])
  async function toggle(it) {
    if (it.done_on) { await supabase.from('bucket_items').update({ done_on: null, entry_id: null }).eq('id', it.id); return load() }
    setBurst(it.id); setTimeout(() => setBurst(null), 900)
    await supabase.from('bucket_items').update({ done_on: localDay() }).eq('id', it.id)
    await load(); setTimeout(() => setPrompt(it), 650)
  }
  const bump = async (g, by) => { await supabase.from('goals').update({ current_value: Math.max(0, +g.current_value + by) }).eq('id', g.id)
    if (+g.current_value < +g.target_value && +g.current_value + by >= +g.target_value) changed('Goal reached'); load() }
  const remove = async () => { await supabase.from(del.table).delete().eq('id', del.id); setDel(null); load() }
  const saveSettings = async patch => { await supabase.from('settings').update(patch).eq('id', 1); changed() }

  const shown = items.filter(i => cat === 'All' || i.category === cat)
  const groups = [...new Set(shown.map(i => i.category))]
  const counts = Object.fromEntries(CATEGORIES.map(c => [c, items.filter(i => i.category === c).length]))
  return (
    <div className="page">
      <header className="hd"><h1>{tab === 'goals' ? 'Goals' : tab === 'us' ? 'Us' : 'To do'}</h1>
        <small>{tab === 'bucket' ? `Things we want to do together · ${items.filter(i => i.done_on).length} of ${items.length} done` : tab === 'goals' ? `${goals.length} goal${goals.length === 1 ? '' : 's'}` : 'Names, colours, notes and notifications'}</small></header>
      {tab === 'bucket' && items.length > 0 && <div className="tr thick"><i style={{ '--w': items.filter(i => i.done_on).length / items.length * 100 + '%' }} /></div>}
      {tab === 'bucket' && <>
        <div className="chips">{['All', ...CATEGORIES].map(c => <button key={c} className={c === cat ? 'on' : ''} onClick={() => setCat(c)}>{c}{c !== 'All' && counts[c] ? ` ${counts[c]}` : ''}</button>)}</div>
        {!items.length && <button className="emptyline big" onClick={() => openAdd({ kind: 'bucket' })}>Nothing here yet. <u>Add the first thing you want to do together</u></button>}
        <div className="stagger" key={cat}>{groups.map(g => <section key={g}><div className="sec">{g}</div>
          {shown.filter(i => i.category === g).sort((a, b) => !!a.done_on - !!b.done_on).map(i => (
            <div key={i.id} className={'bl' + (i.done_on ? ' dn' : '') + (burst === i.id ? ' burst' : '')}>
              <button className="ck" aria-label={i.done_on ? 'Mark not done' : 'Mark done'} onClick={() => toggle(i)}><i /></button>
              <div className="bt-txt" onClick={() => i.entry_id && openEntry(i.entry_id)}><h5>{i.title}</h5>
                <small>{i.done_on ? `Done ${fmt(i.done_on)}${i.entry_id ? ' · see the memory' : ''}` : i.target || ''}</small></div>
              <button className="more" aria-label="Delete" onClick={() => setDel({ table: 'bucket_items', id: i.id, title: i.title })}>×</button>
            </div>))}</section>)}</div>
        <Link to="/ideas" className="card block decide"><div><b>Can’t decide?</b><small>Open Date ideas and spin for one.</small></div><span className="btn sm inv">Date ideas</span></Link>
        <small className="hint center">Ticking one off asks for photos and turns it into a memory.</small>
      </>}
      {tab === 'goals' && <div className="stagger">
        {!goals.length && <button className="emptyline big" onClick={() => openAdd({ kind: 'goal' })}>No goals yet. <u>Set one, like saving for a trip</u></button>}
        {goals.map(g => { const pct = Math.min(100, g.current_value / g.target_value * 100), done = pct >= 100
          return <div key={g.id} className={'gl' + (done ? ' won' : '')}><div className="r"><h5>{g.title}</h5>
            <span>{g.unit === '$' ? `$${(+g.current_value).toLocaleString()} / $${(+g.target_value).toLocaleString()}` : `${g.current_value} / ${g.target_value}`}</span></div>
            <div className="tr"><i style={{ '--w': pct + '%' }} /></div>
            <div className="steps"><button onClick={() => bump(g, g.unit === '$' ? -100 : -1)}>−</button><button onClick={() => bump(g, g.unit === '$' ? 100 : 1)}>{g.unit === '$' ? '+ $100' : '+ 1'}</button>
              {g.unit === '$' && <button onClick={() => bump(g, 500)}>+ $500</button>}<span className="pct">{Math.round(pct)}%</span>
              <button className="more" aria-label="Delete goal" onClick={() => setDel({ table: 'goals', id: g.id, title: g.title })}>×</button></div></div> })}
      </div>}
      {tab === 'us' && <div className="form">
        <label>Together since<input type="date" defaultValue={settings.together_since || ''} onBlur={e => saveSettings({ together_since: e.target.value || null })} /></label>
        <label>Name on the home screen<input defaultValue={settings.app_title || ''} onBlur={e => saveSettings({ app_title: e.target.value })} /></label>
        {members.filter(x => x.user_id === me).map(x => <label key={x.user_id}>Your name<input defaultValue={x.display_name}
          onBlur={async e => { if (e.target.value && e.target.value !== x.display_name) { await supabase.from('members').update({ display_name: e.target.value }).eq('user_id', me); changed('Name saved') } }} /></label>)}
        <div className="field">Colours<small className="hint">Switch any time. Saved on this phone, so you can each have your own.</small><ThemePicker /></div>
        <div className="push-box"><h5>Notifications</h5>
          {push === 'granted' ? <small>On. You’ll hear about new notes, new memories, this-day photos and countdowns.</small>
            : push === 'install-first' ? <small>Add this app to your Home Screen first (Share, then Add to Home Screen), then turn them on here.</small>
            : push === 'denied' ? <small>Blocked in your phone’s settings. Allow notifications for S · A in Settings to turn them on.</small>
            : push === 'unsupported' ? <small>This browser can’t show notifications.</small>
            : <button className="btn" onClick={async () => { try { setPush(await turnOnPush()); changed('Notifications on') } catch (e) { alert('Couldn’t turn on notifications: ' + e.message) } }}>Turn on notifications</button>}</div>
        {notes.length > 0 && <><div className="sec">Our notes</div>{notes.map(n => <div key={n.id} className="note-row">
          <small>{members.find(x => x.user_id === n.from_user)?.display_name || ''} · {fmt(n.created_at, { day: 'numeric', month: 'short', year: 'numeric' })}{!n.opened_at ? ' · not opened yet' : ''}</small>
          <p>{n.from_user === me || n.opened_at ? n.body : 'Sealed until they open it.'}</p></div>)}</>}
        <button className="btn ghost" onClick={() => supabase.auth.signOut()}>Sign out</button>
      </div>}
      {prompt && <div className="sheet-bg" onClick={() => setPrompt(null)}><div className="sheet confirm" onClick={e => e.stopPropagation()}>
        <div className="mono sm center">Done.</div><p>You ticked off “{prompt.title}”. Want to keep it as a memory with photos?</p>
        <div className="two"><button className="btn ghost" onClick={() => setPrompt(null)}>Not now</button>
          <button className="btn" onClick={() => { openAdd({ kind: 'memory', bucket: prompt }); setPrompt(null) }}>Make it a memory</button></div></div></div>}
      {del && <Confirm text={`Delete “${del.title}”?`} yes="Delete" onYes={remove} onNo={() => setDel(null)} />}
    </div>
  )
}
