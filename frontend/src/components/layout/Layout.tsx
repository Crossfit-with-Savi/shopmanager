import React, { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import {
  LayoutDashboard, Package, Tag, Truck, Users, ShoppingCart,
  BarChart3, UserCog, LogOut, Menu, X, Bell, DollarSign
} from 'lucide-react'

const navItems = [
  { section: 'Kryesore', links: [
    { to: '/dashboard',  label: 'Dashboard',    icon: LayoutDashboard },
    { to: '/reports',    label: 'Raporte',      icon: BarChart3 },
  ]},
  { section: 'Katalogu', links: [
    { to: '/products',   label: 'Produktet',    icon: Package },
    { to: '/categories', label: 'Kategorit',    icon: Tag },
    { to: '/suppliers',  label: 'Furnitorët',   icon: Truck },
  ]},
  { section: 'CRM', links: [
    { to: '/customers',  label: 'Klientët',     icon: Users },
    { to: '/orders',     label: 'Porositë',     icon: ShoppingCart },
  ]},
]

const adminNav = { section: 'Administrim', links: [
  { to: '/users', label: 'Përdoruesit', icon: UserCog },
]}

export default function Layout() {
  const { user, logout, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleLogout = () => { logout(); navigate('/login') }

  const allNav = isAdmin ? [...navItems, adminNav] : navItems

  return (
    <div className="layout">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.4)', zIndex:39 }}
          onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`sidebar${sidebarOpen ? ' open' : ''}`}>
        <div className="sidebar-logo">
          <h1>🛒 <span>Shop</span>Manager</h1>
        </div>

        <nav className="sidebar-nav">
          {allNav.map(section => (
            <div className="nav-section" key={section.section}>
              <div className="nav-section-title">{section.section}</div>
              {section.links.map(link => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <link.icon size={17} />
                  {link.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-badge">
            <div className="user-avatar">{user?.name?.[0]?.toUpperCase()}</div>
            <div className="user-info">
              <div className="user-name">{user?.name}</div>
              <div className="user-role">{user?.role}</div>
            </div>
            <button onClick={handleLogout} className="btn-icon" title="Dil" style={{ border:'none', color:'#9ca3af' }}>
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="main-content">
        <header className="topbar">
          <div style={{ display:'flex', alignItems:'center', gap:12 }}>
            <button className="btn-icon" onClick={() => setSidebarOpen(v => !v)}
              style={{ display:'none' }} id="menu-toggle">
              <Menu size={20} />
            </button>
            <div style={{ fontSize:13, color:'var(--gray-400)' }}>
              Sistema e Menaxhimit të Dyqanit
            </div>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:12 }}>
            <div style={{ fontSize:13, color:'var(--gray-600)' }}>
              Mirëse vini, <strong>{user?.name}</strong>
            </div>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
