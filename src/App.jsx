import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useState } from 'react'
import { Routes, Route, NavLink, useLocation } from 'react-router-dom'
import { supabase } from './lib/supabase'
import Login from './pages/Login'
import Home from './pages/Home'
// The map is the heaviest page, so it only downloads when you open it.
const Atlas = lazy(() => import('./pages/Atlas'))
// Other pages load in the background right after Home appears, so switching tabs stays instant.
const load = { journal: () => import('./pages/Journal'), plans: () => import('./pages/Plans'), add: () => import('./components/AddSheet'), entry: () => import('./components/EntryView') }
const Welcome = lazy(() => import('./components/Welcome'))
const Journal = lazy(load.journal), Plans = lazy(load.plans), AddSheet = lazy(load.add), EntryView = lazy(load.entry)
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
  const loc = useLocation()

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
    const said = { entries: r => `added ${r.kind === 'date' ? 'a date' : 'a memory'}: ${r.title}`, notes: () => 'left you a note', bucket_items: r => r.done_on ? `ticked off ${r.title}` : `added to someday: ${r.title}` }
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
        <main key={loc.pathname} className="route">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/journal" element={<Suspense fallback={<div className="page" />}><Journal /></Suspense>} />
            <Route path="/atlas" element={<Suspense fallback={<div className="page" />}><Atlas /></Suspense>} />
            <Route path="/plans" element={<Suspense fallback={<div className="page" />}><Plans /></Suspense>} />
          </Routes>
        </main>
        <nav className="bar">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/journal">Journal</NavLink>
          <button className="add" aria-label="Add something" onClick={() => setSheet({})}>+</button>
          <NavLink to="/atlas">Atlas</NavLink>
          <NavLink to="/plans">Plans</NavLink>
        </nav>
        <Suspense fallback={null}>{viewing && <EntryView id={viewing} onClose={() => setViewing(null)} />}
        {sheet && <AddSheet {...sheet} onClose={text => { setSheet(null); if (text) changed(text) }} />}</Suspense>
        {welcome && <Suspense fallback={null}><Welcome me={uid} onDone={() => { setWelcome(false); setVersion(v => v + 1) }} /></Suspense>}
        {seal && <Seal text={seal} onDone={hideSeal} />}
        {toast && <button className="toast" onClick={() => { if (toast.entry) setViewing(toast.entry); setToast(null) }}><i />{toast.text}</button>}
      </div>
    </Ctx.Provider>
  )
}
