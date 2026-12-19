import { useState } from 'react'
import { Link } from 'react-router-dom'
import logo from '../assets/logo eltronics.jpeg'
import { useAuth } from '../contexts/AuthContext'
import { DEFAULT_STORE_SETTINGS, PRODUCT_CATEGORIES } from '../data/adminSeed'

function buildWhatsAppUrl(phone, message) {
  const digits = String(phone || DEFAULT_STORE_SETTINGS.contactPhone).replace(/\D/g, '')
  const normalized = digits.startsWith('0') ? `94${digits.slice(1)}` : digits
  const query = message ? `?text=${encodeURIComponent(message)}` : ''
  return `https://wa.me/${normalized}${query}`
}

function Header({
  searchQuery = '',
  onSearchChange,
  onSearchSubmit,
  cartCount = 0,
  onCartClick,
  selectedCategory = 'All Categories',
  onCategorySelect,
  settings = DEFAULT_STORE_SETTINGS
}) {
  const { isAuthenticated, isAdmin, user, signOut } = useAuth()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const categories = ['All Categories', ...PRODUCT_CATEGORIES]
  const contactPhone = settings.contactPhone || DEFAULT_STORE_SETTINGS.contactPhone
  const whatsappUrl = buildWhatsAppUrl(
    contactPhone,
    `Hi ${settings.storeName || 'Eltronics'}, I have a question about your products.`
  )

  const handleFormSubmit = (event) => {
    event.preventDefault()
    onSearchSubmit?.()
    setMobileMenuOpen(false)
  }

  const handleCategoryClick = (category) => {
    onCategorySelect?.(category)
    setMobileMenuOpen(false)
  }

  const closeMobileMenu = () => setMobileMenuOpen(false)

  return (
    <header className="site-header">
      <div className="header">
        <Link to="/" className="logo">
          <span className="logo-mark">
            <img src={logo} alt="Eltronics logo" />
          </span>
          <span>{settings.storeName || 'Eltronics'}</span>
        </Link>

        <form className="search-pill" onSubmit={handleFormSubmit}>
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => onSearchChange?.(event.target.value)}
            placeholder="Search for products, boards, sensors..."
          />
          <button type="submit" className="search-pill-btn" aria-label="Search products">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </button>
        </form>

        <div className="header-actions">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="header-hotline"
            title="Message us on WhatsApp"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
            <div className="header-hotline-text">
              <small>Hotline / WhatsApp</small>
              <strong>{contactPhone}</strong>
            </div>
          </a>

          <button
            type="button"
            className="header-cart-btn"
            onClick={onCartClick}
            aria-label={`Shopping cart with ${cartCount} items`}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
            <span className="header-cart-badge">{cartCount}</span>
          </button>

          <div className="header-auth">
            {isAuthenticated ? (
              <div className="header-auth-signed">
                {isAdmin && (
                  <Link to="/admin/dashboard" className="header-admin-pill">
                    Admin Panel
                  </Link>
                )}
                <button
                  type="button"
                  className="header-auth-btn"
                  onClick={signOut}
                  title={user?.email || 'Signed in'}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <div className="header-auth-text">
                    <small>{user?.user_metadata?.full_name || 'Account'}</small>
                    <strong>Sign Out</strong>
                  </div>
                </button>
              </div>
            ) : (
              <Link to="/signin" className="header-auth-btn ghost-link">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
                <span className="header-auth-text">Log in</span>
              </Link>
            )}
          </div>

          <button
            type="button"
            className="mobile-menu-btn"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            )}
          </button>
        </div>
      </div>

      <nav className="category-navbar" aria-label="Product categories">
        <div className="category-navbar-inner">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              className={`category-nav-link ${selectedCategory === category ? 'is-active' : ''}`}
              onClick={() => handleCategoryClick(category)}
            >
              {category}
            </button>
          ))}
        </div>
      </nav>

      {mobileMenuOpen && (
        <div id="mobile-nav-drawer" className="mobile-nav-drawer">
          <div className="mobile-nav-links">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                className={`mobile-nav-item ${selectedCategory === category ? 'is-active' : ''}`}
                onClick={() => handleCategoryClick(category)}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="mobile-nav-actions">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="whatsapp-btn"
              onClick={closeMobileMenu}
            >
              WhatsApp Support ({contactPhone})
            </a>
            {isAuthenticated ? (
              <>
                {isAdmin && (
                  <Link
                    to="/admin/dashboard"
                    className="primary ghost-link small-button"
                    onClick={closeMobileMenu}
                  >
                    Admin Panel
                  </Link>
                )}
                <button
                  type="button"
                  className="ghost small"
                  onClick={() => {
                    signOut()
                    closeMobileMenu()
                  }}
                >
                  Sign Out
                </button>
              </>
            ) : (
              <Link
                to="/signin"
                className="primary ghost-link small-button"
                onClick={closeMobileMenu}
              >
                Log in
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  )
}

export default Header
