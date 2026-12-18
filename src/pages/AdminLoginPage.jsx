import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import App from '../App'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabaseClient'

function AdminLoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { isAuthenticated, isAdmin, loading, isConfigured, signIn } = useAuth()
  const [email, setEmail] = useState(() => location.state?.registeredEmail || '')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const notice = location.state?.notice || ''

  if (!loading && isAuthenticated) {
    return <Navigate to={isAdmin ? '/admin/dashboard' : '/'} replace />
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      let isAdminUser = false
      if (typeof signIn === 'function') {
        const result = await signIn(email, password)
        isAdminUser = result.isAdmin
      } else {
        if (!supabase) {
          throw new Error('Database & auth are not configured.')
        }
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        })
        if (authError) {
          throw new Error(authError.message || 'Invalid email or password.')
        }
        const { data: adminCheck } = await supabase.rpc('is_admin')
        isAdminUser = Boolean(adminCheck)
      }
      navigate(isAdminUser ? '/admin/dashboard' : '/', { replace: true })
    } catch (err) {
      setError(err.message || 'Invalid email or password.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-site">
      <App />
      <div className="auth-overlay" role="dialog" aria-modal="true" aria-label="Sign in">
        <div className="auth-overlay-panel auth-overlay-panel--admin">
          <Link to="/" className="auth-overlay-close" aria-label="Close dialog">
            ×
          </Link>

          <div className="auth-overlay-copy">
            <div className="eyebrow">Welcome back</div>
            <h1>Sign in</h1>
            <div className="auth-overlay-subtitle">
              <span className="auth-protect-dot" aria-hidden="true" />
              <span>Your information is protected</span>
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
                placeholder="Email"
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

            {notice && <div className="admin-success">{notice}</div>}
            {error && <div className="auth-overlay-error">{error}</div>}

            <button
              type="submit"
              className="primary auth-overlay-submit"
              disabled={submitting || !isConfigured}
            >
              {submitting ? 'Signing in...' : 'Continue'}
            </button>

            <div className="auth-overlay-links">
              <span>Don&apos;t have an account?</span>{' '}
              <Link to="/create-account">Register</Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default AdminLoginPage
