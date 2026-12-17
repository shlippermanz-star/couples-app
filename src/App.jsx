import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useState } from 'react'
import { Routes, Route, Navigate, NavLink, useLocation } from 'react-router-dom'
import { supabase } from './lib/supabase'
import Login from './pages/Login'
import Home from './pages/Home'
import ThemePicker from './components/ThemePicker'
// Other pages load in the background right after Home appears, so switching pages stays instant.
const load = { journal: () => import('./pages/Journal'), plans: () => import('./pages/Plans'), add: () => import('./components/AddSheet'), entry: () => import('./components/EntryView'),
  travel: () => import('./pages/Travel'), thisday: () => import('./pages/ThisDay'), ideas: () => import('./pages/Ideas') }
const Welcome = lazy(() => import('./components/Welcome'))
const Journal = lazy(load.journal), Plans = lazy(load.plans), AddSheet = lazy(load.add), EntryView = lazy(load.entry), Travel = lazy(load.travel), ThisDay = lazy(load.thisday), Ideas = lazy(load.ideas)
const prefetch = () => (window.requestIdleCallback || setTimeout)(() => Object.values(load).forEach(f => f()), { timeout: 2500 })
import { Seal } from './components/ui'

// Shared actions any page can use: open the add sheet, open a memory, show the saved seal.
const Ctx = createContext()
export const useApp = () => useContext(Ctx)

export default function App() {
  const [session, setSession] = useState(undefined)
  const [sheet, setSheet] = useState(null)     // { kind, entry?, bucket? } when the add/edit sheet is open
  const [viewing, setViewing] = useState(null) // entry id being viewed
  const [seal, setSeal] = useState(null)
  const [version, setVersion] = useState(0)    // bumps after any change so pages reload
  const [toast, setToast] = useState(null)   // live update from the other person
  const [menu, setMenu] = useState(false)
  const loc = useLocation()
  useEffect(() => setMenu(false), [loc.pathname])

  // Live updates: when the other person adds something, show it right away.
  const uid = session?.user?.id
  useEffect(() => { if (uid) prefetch() }, [uid])
  // First sign-in: show the welcome steps if this person has no name yet.
  const [welcome, setWelcome] = useState(false)
  useEffect(() => {
    if (!uid || localStorage.getItem('welcomed-' + uid)) return
    supabase.from('members').select('display_name').eq('user_id', uid).single().then(({ data }) => { if (data && !data.display_name) setWelcome(true) })
  }, [uid])
  useEffect(() => {
    if (!uid) return
    let names = {}
    supabase.from('members').select('*').then(({ data }) => { names = Object.fromEntries((data || []).map(m => [m.user_id, m.display_name])) })
    const said = { entries: r => `added ${r.kind === 'date' ? 'a date' : 'a memory'}: ${r.title}`, notes: () => 'left you a note', bucket_items: r => r.done_on ? `ticked off ${r.title}` : `added to the to do list: ${r.title}` }
    const ch = supabase.channel('live')
    for (const table of Object.keys(said)) ch.on('postgres_changes', { event: '*', schema: 'public', table }, ({ eventType, new: r }) => {
      setVersion(v => v + 1)
      const who = r?.created_by || r?.from_user
      if (!who || who === uid || eventType === 'DELETE') return
      if (eventType === 'UPDATE' && !(table === 'bucket_items' && r.done_on)) return
      setToast({ text: `${names[who] || 'They'} ${said[table](r)}`, entry: table === 'entries' ? r.id : null })
    })
    ch.subscribe()
    return () => supabase.removeChannel(ch)
  }, [uid])
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 6000); return () => clearTimeout(t) }, [toast])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const changed = useCallback(text => { setVersion(v => v + 1); if (text) setSeal(text) }, [])
  const hideSeal = useCallback(() => setSeal(null), [])

  if (session === undefined) return null
  if (!session) return <Login />

  const api = { openAdd: (o = {}) => setSheet(o), openEntry: setViewing, changed, version, me: session.user.id }
  return (
    <Ctx.Provider value={api}>
      <div className="app">
        <TopBar path={loc.pathname} onMenu={() => setMenu(true)} onAdd={() => setSheet({})} />
        <main key={loc.pathname} className="route">
          <Suspense fallback={<div className="page" />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/thisday" element={<ThisDay />} />
            <Route path="/journal" element={<Journal />} />
            <Route path="/travel" element={<Travel />} />
            <Route path="/todo" element={<Plans tab="bucket" />} />
            <Route path="/ideas" element={<Ideas />} />
            <Route path="/goals" element={<Plans tab="goals" />} />
            <Route path="/us" element={<Plans tab="us" />} />
            <Route path="/atlas" element={<Navigate to="/travel" replace />} />
            <Route path="/plans" element={<Navigate to="/todo" replace />} />
          </Routes>
          </Suspense>
        </main>
        {menu && <Menu onClose={() => setMenu(false)} />}
        <Suspense fallback={null}>{viewing && <EntryView id={viewing} onClose={() => setViewing(null)} />}
        {sheet && <AddSheet {...sheet} onClose={text => { setSheet(null); if (text) changed(text) }} />}</Suspense>
        {welcome && <Suspense fallback={null}><Welcome me={uid} onDone={() => { setWelcome(false); setVersion(v => v + 1) }} /></Suspense>}
        {seal && <Seal text={seal} onDone={hideSeal} />}
        {toast && <button className="toast" onClick={() => { if (toast.entry) setViewing(toast.entry); setToast(null) }}><i />{toast.text}</button>}
      </div>
    </Ctx.Provider>
  )
}

const PAGES = [['/', 'Home', 'Today and what is next'], ['/thisday', 'This day', 'Photos from today in past years'], ['/journal', 'Journal', 'Dates, memories, photos, calendar'],
  ['/travel', 'Travel', 'Everywhere we have been'], ['/todo', 'To do', 'Things we want to do together'], ['/ideas', 'Date ideas', 'Spin for a date'], ['/goals', 'Goals', 'Saving up, and other goals'], ['/us', 'Us', 'Names, notes, notifications']]
const titleOf = p => PAGES.find(x => x[0] === p)?.[1] || ''

// Top-left button opens the menu; top-right adds something. Home has its own dark header, so the bar sits on top of it.
function TopBar({ path, onMenu, onAdd }) {
  return <div className={'topbar' + (path === '/' ? ' on-block' : '')}>
    <button className="sq menu-btn" onClick={onMenu} aria-label="Open the menu"><svg width="20" height="14" viewBox="0 0 20 14"><path d="M1 1h18M1 7h18M1 13h12" /></svg></button>
    <span className="tb-title">{path === '/' ? '' : titleOf(path)}</span>
    <button className="sq add-btn" onClick={onAdd} aria-label="Add something">+</button>
  </div>
}

function Menu({ onClose }) {
  const [closing, setClosing] = useState(false)
  const close = () => { setClosing(true); setTimeout(onClose, 220) }
  useEffect(() => { const k = e => e.key === 'Escape' && close(); addEventListener('keydown', k); return () => removeEventListener('keydown', k) })
  return <div className={'menu' + (closing ? ' out' : '')} role="dialog" aria-label="Menu">
    <div className="menu-top"><small>Where to?</small><button className="menu-x" onClick={close} aria-label="Close the menu">×</button></div>
    <nav className="menu-list">{PAGES.map(([to, name, sub], k) => <NavLink key={to} to={to} end style={{ '--k': k }}><span className="mn">{name}</span><small>{sub}</small></NavLink>)}</nav>
    <div className="menu-foot"><small>Colours</small><ThemePicker compact /></div>
  </div>
}
