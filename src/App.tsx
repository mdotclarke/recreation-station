import { useEffect, useState } from 'react'
import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { configured, supabase } from './lib/supabase'
import { DataProvider, useData } from './lib/data'
import Login from './pages/Login'
import Home from './pages/Home'
import Plan from './pages/Plan'
import { AreaPage, AreasPage } from './pages/Areas'
import Garden from './pages/Garden'
import Kitchen from './pages/Kitchen'
import { PersonPage, TeamPage } from './pages/Team'
import Docs from './pages/Docs'
import { Avatar } from './components/ui'

const NAV = [
  { to: '/', label: 'This week', icon: '☀' },
  { to: '/plan', label: 'Roadmap', icon: '▦' },
  { to: '/areas', label: 'Areas', icon: '◎' },
  { to: '/garden', label: 'Garden', icon: '❀' },
  { to: '/kitchen', label: 'Kitchen', icon: '♨' },
  { to: '/team', label: 'Team', icon: '☺' },
  { to: '/docs', label: 'Docs', icon: '❐' },
]

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (!configured) return <div className="login"><div className="login-card"><h2>Almost there</h2>
    <p>Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> (see SETUP.md), then reload.</p></div></div>
  if (session === undefined) return <div className="loading">Loading…</div>
  if (!session) return <Login />
  return <DataProvider session={session}><BrowserRouter><Shell /></BrowserRouter></DataProvider>
}

function Shell() {
  const { me, loading, error, session } = useData()
  if (loading) return <div className="loading">Loading…</div>
  if (!me) return <div className="login"><div className="login-card">
    <h2>You're signed in, but not on the team list</h2>
    <p className="muted">Signed in as {session.user.email}. {error ?? 'Ask Ayla or Mike to add this email on the Team page.'}</p>
    <button className="btn" onClick={() => supabase.auth.signOut()}>Sign out</button></div></div>
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">✿</span> Recreation Station</div>
        <nav>{NAV.map(n => <NavLink key={n.to} to={n.to} end={n.to === '/'}><span className="nav-icon">{n.icon}</span><span>{n.label}</span></NavLink>)}</nav>
        <div className="me">
          <NavLink to={`/team/${me.id}`} className="person-name"><Avatar id={me.id} />{me.full_name}</NavLink>
          <button className="link-btn small" onClick={() => supabase.auth.signOut()}>Sign out</button>
        </div>
      </aside>
      <main>
        <div className="topbar">
          <div className="brand"><span className="brand-mark">✿</span> Recreation Station</div>
          <NavLink to="/docs" className="small">Docs</NavLink>
          <NavLink to={`/team/${me.id}`} aria-label="My profile"><Avatar id={me.id} size={30} /></NavLink>
        </div>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/plan" element={<Plan />} />
          <Route path="/areas" element={<AreasPage />} />
          <Route path="/areas/:id" element={<AreaPage />} />
          <Route path="/garden" element={<Garden />} />
          <Route path="/kitchen" element={<Kitchen />} />
          <Route path="/team" element={<TeamPage />} />
          <Route path="/team/:id" element={<PersonPage />} />
          <Route path="/docs" element={<Docs />} />
          <Route path="*" element={<div className="page"><h1>Not found</h1></div>} />
        </Routes>
      </main>
      <nav className="bottom-nav">{NAV.slice(0, 6).map(n => <NavLink key={n.to} to={n.to} end={n.to === '/'}>
        <span className="nav-icon">{n.icon}</span><span>{n.label}</span></NavLink>)}</nav>
    </div>
  )
}
