import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { pushState, turnOnPush } from '../lib/push'

// First sign-in: three quick questions, then the seal. Shows once per person.
export default function Welcome({ me, onDone }) {
  const [step, setStep] = useState(0), [name, setName] = useState(''), [since, setSince] = useState(''), [hasSince, setHasSince] = useState(false), [partner, setPartner] = useState(null), [busy, setBusy] = useState(false)
  useEffect(() => { (async () => {
    const [s, m] = await Promise.all([supabase.from('settings').select('*').eq('id', 1).single(), supabase.from('members').select('*')])
    if (s.data?.together_since) { setHasSince(true); setSince(s.data.together_since) }
    setPartner((m.data || []).find(x => x.user_id !== me)?.display_name || null)
  })() }, [me])
  const push = pushState()
  const steps = ['name', ...(hasSince ? [] : ['since']), ...(push === 'default' ? ['push'] : []), 'done']
  const cur = steps[step], next = () => setStep(s => s + 1)

  const saveName = async e => {
    e.preventDefault(); if (!name.trim()) return; setBusy(true)
    await supabase.from('members').update({ display_name: name.trim() }).eq('user_id', me)
    // Initials on the home crest, made from both names (until you pick your own).
    const { data: m } = await supabase.from('members').select('*'), { data: s } = await supabase.from('settings').select('*').eq('id', 1).single()
    const names = (m || []).map(x => x.display_name).filter(Boolean)
    if (names.length === 2 && !s?.app_title) await supabase.from('settings').update({ app_title: names.map(n => n[0].toUpperCase()).join(' · ') }).eq('id', 1)
    setBusy(false); next()
  }
  const saveSince = async e => { e.preventDefault(); if (since) await supabase.from('settings').update({ together_since: since }).eq('id', 1); next() }
  const finish = () => { localStorage.setItem('welcomed-' + me, '1'); onDone() }
  useEffect(() => { if (cur === 'done') { const t = setTimeout(finish, 2600); return () => clearTimeout(t) } }, [cur])

  return (
    <div className="welcome" role="dialog" aria-modal="true" aria-label="Welcome">
      <div className="w-dots">{steps.slice(0, -1).map((s, i) => <i key={s} className={i <= step ? 'on' : ''} />)}</div>
      <div className="w-step" key={cur}>
        {cur === 'name' && <form onSubmit={saveName}>
          <small>Welcome in</small><h2>What should we call you?</h2>
          <p>{partner ? `${partner} is already here. ` : ''}Your name shows up on the notes and memories you add.</p>
          <input autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="Your first name" maxLength={24} />
          <button className="btn" disabled={!name.trim() || busy}>{busy ? 'Saving' : 'Continue'}</button></form>}
        {cur === 'since' && <form onSubmit={saveSince}>
          <small>The beginning</small><h2>When did it all begin?</h2>
          <p>The home screen counts every day since, and celebrates the milestones.</p>
          <input type="date" value={since} max={new Date().toLocaleDateString('en-CA')} onChange={e => setSince(e.target.value)} />
          <button className="btn" disabled={!since}>Continue</button>
          <button type="button" className="w-skip" onClick={next}>Set it later</button></form>}
        {cur === 'push' && <div>
          <small>Stay close</small><h2>Know when they add something</h2>
          <p>A quiet note on your phone for sealed letters, new memories, photos from this day in past years, and countdowns.</p>
          <button className="btn" onClick={async () => { try { await turnOnPush() } catch { /* can turn on later in Plans */ } next() }}>Turn on notifications</button>
          <button type="button" className="w-skip" onClick={next}>Not now</button></div>}
        {cur === 'done' && <div className="w-done" onClick={finish}>
          <div className="seal"><span>S·A</span></div>
          <h2>Welcome home{name ? `, ${name.trim()}` : ''}</h2><p>Everything you add here is just for the two of you.</p></div>}
      </div>
    </div>
  )
}
