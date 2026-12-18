import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import App from '../App'
import { useAuth } from '../contexts/AuthContext'

function AdminLoginPage() {
  const navigate = useNavigate()
  const { isAuthenticated, isAdmin, loading, isConfigured, signInAdmin } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (!loading && isAuthenticated && isAdmin) {
    return <Navigate to="/admin/dashboard" replace />
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      await signInAdmin(email, password)
      navigate('/admin/dashboard', { replace: true })
    } catch (err) {
      setError(err.message || 'Invalid admin email or password.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-site">
      <App />
      <div className="auth-overlay" role="dialog" aria-modal="true" aria-label="Admin sign in">
        <div className="auth-overlay-panel auth-overlay-panel--admin">
          <Link to="/" className="auth-overlay-close" aria-label="Close dialog">
            ×
          </Link>

          <div className="auth-overlay-copy">
            <div className="eyebrow">Admin access</div>
            <h1>Admin Sign in</h1>
            <div className="auth-overlay-subtitle">
              <span className="auth-protect-dot" aria-hidden="true" />
              <span>Authenticated via Supabase Auth &amp; Row Level Security</span>
            </div>
          </div>

          <form className="auth-overlay-form" onSubmit={handleSubmit}>
            {!isConfigured && (
              <div className="auth-overlay-error">
                Database not configured. Add <code>VITE_SUPABASE_URL</code> and{' '}
                <code>VITE_SUPABASE_ANON_KEY</code> in your <code>.env</code> file (or GitHub
                Actions secrets for deployment) and rebuild.
              </div>
            )}

            <label>
              Email
              <input
                type="email"
                required
                placeholder="Admin email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
              />
            </label>

            <label>
              Password
              <input
                type="password"
                required
                placeholder="Password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
              />
            </label>

            {error && <div className="auth-overlay-error">{error}</div>}

            <button
              type="submit"
              className="primary auth-overlay-submit"
              disabled={submitting || !isConfigured}
            >
              {submitting ? 'Signing in...' : 'Continue'}
            </button>

            <div className="auth-overlay-links">
              <span>Admin only access</span>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default AdminLoginPage
