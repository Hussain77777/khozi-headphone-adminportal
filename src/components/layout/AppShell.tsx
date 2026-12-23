import { memo, useCallback, useEffect, useMemo, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { apiGet } from '../../api/client'
import { useAuth } from '../../auth/AuthContext'
import { initials, personName } from '../../utils/format'
import BrandMark from './BrandMark'
import NavIcon, { type IconName } from './NavIcon'

const links: Array<{ to: string; label: string; icon: IconName; badge?: boolean; permission?: string }> = [
  { to: '/', label: 'Dashboard', icon: 'dashboard' },
  { to: '/families', label: 'Families', icon: 'families' },
  { to: '/headphones', label: 'Headphones', icon: 'headphones' },
  { to: '/recovery', label: 'PIN and ownership', icon: 'recovery', badge: true },
  { to: '/support', label: 'Support', icon: 'support', permission: 'recovery.check' },
  { to: '/notifications', label: 'Notifications', icon: 'notifications' }
  // Hidden from the menu for now. The pages still open by their address.
  // { to: '/data-requests', label: 'Data requests', icon: 'data' },
  // { to: '/team', label: 'Team and roles', icon: 'team' },
  // { to: '/activity', label: 'Activity log', icon: 'activity', permission: 'activity.view' }
]

function isMobile() {
  return window.matchMedia('(max-width: 980px)').matches
}

function AppShell() {
  const { user, logout, can } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [query, setQuery] = useState('')
  const [openCount, setOpenCount] = useState(0)
  const [sidebarOpen, setSidebarOpen] = useState(() => (typeof window === 'undefined' ? true : !isMobile()))

  useEffect(() => {
    apiGet<{ open: number }>('/recovery/summary').then((res) => setOpenCount(res.data.open)).catch(() => undefined)
  }, [])

  useEffect(() => {
    const media = window.matchMedia('(max-width: 980px)')
    const sync = () => setSidebarOpen(!media.matches)
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    if (isMobile()) setSidebarOpen(false)
  }, [location.pathname])

  const visibleLinks = useMemo(() => links.filter((link) => !link.permission || can(link.permission)), [can])

  const onSearch = useCallback((event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && query.trim()) navigate(`/families?search=${encodeURIComponent(query.trim())}`)
  }, [navigate, query])

  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (event.key !== '/' || target?.closest('input, textarea, select')) return
      event.preventDefault()
      document.getElementById('portal-search')?.focus()
    }
    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [])

  const onLogout = useCallback(async () => {
    await logout()
    navigate('/login')
  }, [logout, navigate])

  const toggleSidebar = useCallback(() => {
    setSidebarOpen((current) => !current)
  }, [])

  return (
    <div className={sidebarOpen ? 'shell' : 'shell collapsed'}>
      {sidebarOpen && isMobile() ? <button className="nav-backdrop" aria-label="Close menu" onClick={() => setSidebarOpen(false)} /> : null}
      <aside className={sidebarOpen ? 'sidebar open' : 'sidebar'}>
        <div className="brand-lockup">
          <BrandMark />
          <div>
            <div>Khozi Halo</div>
            <span className="brand-sub">Admin portal</span>
          </div>
        </div>
        <nav className="nav">
          {visibleLinks.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.to === '/'}>
              <span className="nav-label">
                <NavIcon name={link.icon} />
                <span>{link.label}</span>
              </span>
              {link.badge && openCount ? <span className="badge">{openCount}</span> : null}
            </NavLink>
          ))}
        </nav>
        <div className="user-box">
          <div className="user-row">
            <span className="avatar">{initials(personName(user?.first_name, user?.last_name) || 'KH')}</span>
            <div>
              <strong>{personName(user?.first_name, user?.last_name)}</strong>
              <div className="muted">{user?.role_label}</div>
            </div>
          </div>
          <button className="btn ghost" onClick={onLogout}>Sign out</button>
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <button
            className="menu-btn"
            type="button"
            aria-label={sidebarOpen ? 'Collapse menu' : 'Expand menu'}
            aria-expanded={sidebarOpen}
            onClick={toggleSidebar}
          >
            <NavIcon name="menu" />
          </button>
          <label className="search">
            <svg className="search-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></svg>
            <input id="portal-search" aria-label="Search families, emails, KH IDs, MAC addresses or request IDs" value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={onSearch} placeholder="Search families, emails, KH IDs, MAC addresses or request IDs" />
            <kbd>/</kbd>
          </label>
          <div className="muted topbar-meta">Times shown in UK time (GMT)</div>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default memo(AppShell)
