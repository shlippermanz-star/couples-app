import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useState } from 'react'
import { Routes, Route, NavLink, useLocation } from 'react-router-dom'
import { supabase } from './lib/supabase'
import Login from './pages/Login'
import Home from './pages/Home'
import Journal from './pages/Journal'
// The map is the heaviest page, so it only downloads when you open it.
const Atlas = lazy(() => import('./pages/Atlas'))
import Plans from './pages/Plans'
import AddSheet from './components/AddSheet'
import EntryView from './components/EntryView'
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
  const loc = useLocation()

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
            <Route path="/journal" element={<Journal />} />
            <Route path="/atlas" element={<Suspense fallback={<div className="page" />}><Atlas /></Suspense>} />
            <Route path="/plans" element={<Plans />} />
          </Routes>
        </main>
        <nav className="bar">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/journal">Journal</NavLink>
          <button className="add" aria-label="Add something" onClick={() => setSheet({})}>+</button>
          <NavLink to="/atlas">Atlas</NavLink>
          <NavLink to="/plans">Plans</NavLink>
        </nav>
        {viewing && <EntryView id={viewing} onClose={() => setViewing(null)} />}
        {sheet && <AddSheet {...sheet} onClose={text => { setSheet(null); if (text) changed(text) }} />}
        {seal && <Seal text={seal} onDone={hideSeal} />}
      </div>
    </Ctx.Provider>
  )
}
