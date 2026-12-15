import { useEffect, useState } from 'react'
import { Routes, Route, NavLink } from 'react-router-dom'
import { supabase } from './lib/supabase'
import Login from './pages/Login'
import Home from './pages/Home'
import Journal from './pages/Journal'
import Atlas from './pages/Atlas'
import Plans from './pages/Plans'
import AddSheet from './components/AddSheet'

export default function App() {
  const [session, setSession] = useState(undefined)
  const [adding, setAdding] = useState(false)
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return null
  if (!session) return <Login />

  return (
    <div className="app">
      <main key={refresh}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/journal" element={<Journal />} />
          <Route path="/atlas" element={<Atlas />} />
          <Route path="/plans" element={<Plans />} />
        </Routes>
      </main>
      <nav className="bar">
        <NavLink to="/" end>Home</NavLink>
        <NavLink to="/journal">Journal</NavLink>
        <button className="add" aria-label="Add something" onClick={() => setAdding(true)}>+</button>
        <NavLink to="/atlas">Atlas</NavLink>
        <NavLink to="/plans">Plans</NavLink>
      </nav>
      {adding && <AddSheet onClose={saved => { setAdding(false); if (saved) setRefresh(r => r + 1) }} />}
    </div>
  )
}
