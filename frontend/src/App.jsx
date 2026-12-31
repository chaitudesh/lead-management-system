import { useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes } from 'react-router-dom'
import api from './api'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Leads from './pages/Leads'
import LeadForm from './pages/LeadForm'
import LeadDetails from './pages/LeadDetails'
import Users from './pages/Users'
import Statuses from './pages/Statuses'

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user')))
  if (!user) return <Routes><Route path="/login" element={<Login onLogin={setUser} />} /><Route path="*" element={<Navigate to="/login" />} /></Routes>
  const admin = user.role === 'admin'

  async function logout() {
    await api.post('/logout').catch(() => {})
    localStorage.clear()
    setUser(null)
  }

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <Link className="app-brand" to="/">
          <span className="app-brand-mark" aria-hidden="true">LM</span>
          <span>Lead<br /><small>Management</small></span>
        </Link>
        <nav className="app-nav" aria-label="Main navigation">
          <NavLink className="app-nav-link" to="/" end>
            <span className="app-nav-icon" aria-hidden="true">⌂</span><span>Dashboard</span>
          </NavLink>
          <NavLink className="app-nav-link" to="/leads">
            <span className="app-nav-icon" aria-hidden="true">◫</span><span>Leads</span>
          </NavLink>
          {admin && <NavLink className="app-nav-link" to="/users">
            <span className="app-nav-icon" aria-hidden="true">♙</span><span>Users</span>
          </NavLink>}
          {admin && <NavLink className="app-nav-link" to="/statuses">
            <span className="app-nav-icon" aria-hidden="true">✓</span><span>Statuses</span>
          </NavLink>}
        </nav>
        <div className="app-sidebar-bottom">
          <button className="app-support" type="button"><span aria-hidden="true">ⓘ</span>Support</button>
          <button className="app-logout" onClick={logout}><span aria-hidden="true">↪</span>Log out</button>
        </div>
      </aside>
      <div className="app-workspace">
        <header className="app-header">
          <div className="app-header-title">
            <span>Workspace</span>
            <strong>Lead Management</strong>
          </div>
          <div className="app-header-actions">
            <button className="app-search" type="button" aria-label="Search"><span aria-hidden="true">⌕</span><span>Search anything</span></button>
            <div className="app-user">
              <span className="app-user-avatar" aria-hidden="true">{user.name?.[0]?.toUpperCase() || 'U'}</span>
              <span className="app-user-name">{user.name}<small>{admin ? 'Administrator' : 'Team member'}</small></span>
            </div>
          </div>
        </header>
        <main className="app-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/leads" element={<Leads admin={admin} />} />
            <Route path="/leads/new" element={<LeadForm />} />
            <Route path="/leads/:id" element={<LeadDetails />} />
            <Route path="/leads/:id/edit" element={<LeadForm />} />
            {admin && <Route path="/users" element={<Users />} />}
            {admin && <Route path="/statuses" element={<Statuses />} />}
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}
