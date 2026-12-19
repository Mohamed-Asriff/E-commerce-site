import { useState } from 'react'
import { Link } from 'react-router-dom'
import logo from '../assets/logo eltronics.jpeg'
import { useAuth } from '../contexts/AuthContext'

const navLinks = ['Bundle Deals', 'Choice', 'SuperDeals', 'Business', 'Robotics', 'Appliances']

function Header({
  searchQuery = '',
  onSearchChange,
  onSearchSubmit,
  cartCount = 0,
  onCartClick,
  onAllCategoriesClick
}) {
  const { isAuthenticated, isAdmin, user, signOut } = useAuth()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleFormSubmit = (event) => {
    event.preventDefault()
    onSearchSubmit?.()
    setMobileMenuOpen(false)
  }

  const closeMobileMenu = () => setMobileMenuOpen(false)

  return (
    <header className="site-header">
      <div className="header">
        <div className="logo">
          <span className="logo-mark">
            <img src={logo} alt="Eltronics logo" />
          </span>
          Eltronics
        </div>

        <form className="search" onSubmit={handleFormSubmit}>
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => onSearchChange?.(event.target.value)}
            placeholder="Search for components, boards, and tools..."
          />
          <button type="submit" className="primary">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <span>Search</span>
          </button>
        </form>

        <div className="header-actions">
          <button type="button" className="ghost">
            EN / LKR
          </button>
          {isAuthenticated ? (
            <>
              {isAdmin && (
                <Link to="/admin/dashboard" className="ghost ghost-link">
                  Admin Panel
                </Link>
              )}
              <button
                type="button"
                className="ghost"
                onClick={signOut}
                title={user?.email || 'Signed in'}
              >
                Sign Out
              </button>
            </>
          ) : (
            <Link to="/signin" className="ghost ghost-link">
              Sign In
            </Link>
          )}
          <button type="button" className="cart" onClick={onCartClick}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="9" cy="21" r="1"></circle>
              <circle cx="20" cy="21" r="1"></circle>
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
            </svg>
            <span>Cart</span>
            <span className="badge">{cartCount}</span>
          </button>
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
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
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
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <line x1="3" y1="12" x2="21" y2="12"></line>
                <line x1="3" y1="18" x2="21" y2="18"></line>
              </svg>
            )}
          </button>
        </div>
      </div>

      <nav className="nav-row" aria-label="Main navigation">
        <button
          type="button"
          className="nav-link nav-pill"
          onClick={onAllCategoriesClick}
        >
          All Categories
        </button>
        {navLinks.map((link) => (
          <button key={link} type="button" className="nav-link">
            {link}
          </button>
        ))}
      </nav>

      {mobileMenuOpen && (
        <div id="mobile-nav-drawer" className="mobile-nav-drawer">
          <div className="mobile-nav-links">
            <button
              type="button"
              className="nav-link nav-pill"
              onClick={() => {
                onAllCategoriesClick?.()
                closeMobileMenu()
              }}
            >
              All Categories
            </button>
            {navLinks.map((link) => (
              <button
                key={link}
                type="button"
                className="mobile-nav-item"
                onClick={closeMobileMenu}
              >
                {link}
              </button>
            ))}
          </div>

          <div className="mobile-nav-actions">
            <button type="button" className="ghost small" onClick={closeMobileMenu}>
              EN / LKR
            </button>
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
              <>
                <Link
                  to="/signin"
                  className="primary ghost-link small-button"
                  onClick={closeMobileMenu}
                >
                  Sign In
                </Link>
                <Link
                  to="/create-account"
                  className="ghost ghost-link small"
                  onClick={closeMobileMenu}
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}

export default Header
