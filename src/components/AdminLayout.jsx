import { useMemo, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import logo from '../assets/logo eltronics.jpeg'
import { adminCredentials } from '../data/adminSeed'
import { loadAdminOrders, loadAdminProducts, loadAdminSettings } from '../data/adminStore'

function Icon({ name }) {
  const common = {
    width: 18,
    height: 18,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true
  }

  switch (name) {
    case 'dashboard':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
        </svg>
      )
    case 'products':
      return (
        <svg {...common}>
          <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
          <path d="m3.3 7 8.7 5 8.7-5" />
          <path d="M12 22V12" />
        </svg>
      )
    case 'orders':
      return (
        <svg {...common}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="8" y1="13" x2="16" y2="13" />
          <line x1="8" y1="17" x2="14" y2="17" />
        </svg>
      )
    case 'customers':
      return (
        <svg {...common}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      )
    case 'settings':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      )
    case 'menu':
      return (
        <svg {...common}>
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      )
    case 'logout':
      return (
        <svg {...common}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
      )
    case 'store':
      return (
        <svg {...common}>
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
      )
    default:
      return null
  }
}

function AdminLayout({
  children,
  title,
  subtitle,
  eyebrow = 'Admin console',
  actions,
  lowStockCount,
  pendingOrdersCount
}) {
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const badges = useMemo(() => {
    const settings = loadAdminSettings()
    const computedLowStock =
      lowStockCount !== undefined
        ? lowStockCount
        : loadAdminProducts().filter(
            (p) => p.stockStatus === 'Low stock' || p.stockStatus === 'Out of stock'
          ).length
    const computedPending =
      pendingOrdersCount !== undefined
        ? pendingOrdersCount
        : loadAdminOrders().filter((o) => o.status === 'Pending' || o.status === 'Processing')
            .length

    return {
      lowStock: settings.lowStockAlerts !== false ? computedLowStock : 0,
      pending: settings.orderAlerts !== false ? computedPending : 0
    }
  }, [lowStockCount, pendingOrdersCount])

  const handleLogout = () => {
    localStorage.removeItem('admin-auth')
    navigate('/', { replace: true })
  }

  const navItems = [
    { to: '/admin/dashboard', label: 'Dashboard', icon: 'dashboard' },
    {
      to: '/admin/products',
      label: 'Products & Inventory',
      icon: 'products',
      badge: badges.lowStock > 0 ? badges.lowStock : null,
      badgeTone: 'warn'
    },
    {
      to: '/admin/orders',
      label: 'Orders',
      icon: 'orders',
      badge: badges.pending > 0 ? badges.pending : null,
      badgeTone: 'accent'
    },
    { to: '/admin/customers', label: 'Customers', icon: 'customers' },
    { to: '/admin/settings', label: 'Settings', icon: 'settings' }
  ]

  return (
    <div className="admin-shell">
      {sidebarOpen && (
        <div
          className="admin-sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`admin-sidebar ${sidebarOpen ? 'is-open' : ''}`}>
        <div className="admin-sidebar-head">
          <div className="logo">
            <span className="logo-mark">
              <img src={logo} alt="Eltronics logo" />
            </span>
            <div className="admin-brand-text">
              <span>Eltronics</span>
              <small>Admin Panel</small>
            </div>
          </div>
          <button
            type="button"
            className="admin-sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            ×
          </button>
        </div>

        <nav className="admin-nav" aria-label="Admin navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              <span className="admin-nav-left">
                <Icon name={item.icon} />
                <span>{item.label}</span>
              </span>
              {item.badge !== null && item.badge !== undefined && (
                <span className={`admin-nav-badge admin-nav-badge--${item.badgeTone}`}>
                  {item.badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <div className="admin-profile-card">
            <div className="admin-avatar">EA</div>
            <div className="admin-profile-meta">
              <strong>Store Admin</strong>
              <span title={adminCredentials.email}>{adminCredentials.email}</span>
            </div>
          </div>

          <Link to="/" className="admin-home-link">
            <Icon name="store" />
            <span>View storefront</span>
          </Link>

          <button type="button" className="ghost admin-logout" onClick={handleLogout}>
            <Icon name="logout" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-title">
            <button
              type="button"
              className="admin-menu-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Icon name="menu" />
            </button>
            <div>
              <div className="eyebrow">{eyebrow}</div>
              <h1>{title}</h1>
              {subtitle && <p>{subtitle}</p>}
            </div>
          </div>
          {actions && <div className="admin-topbar-actions">{actions}</div>}
        </header>

        {children}
      </main>
    </div>
  )
}

export default AdminLayout
