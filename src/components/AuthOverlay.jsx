import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

function AuthOverlay({ mode }) {
  const isSignIn = mode === 'signin'
  const navigate = useNavigate()
  const { signUpCustomer, isConfigured } = useAuth()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [city, setCity] = useState('')
  const [address, setAddress] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!isSignIn) {
      if (!fullName.trim()) {
        setError('Please enter your full name.')
        return
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.')
        return
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.')
        return
      }
    }

    setSubmitting(true)
    try {
      await signUpCustomer({ email, password, fullName, phone, city, address })
      navigate('/signin', {
        replace: true,
        state: {
          registeredEmail: email.trim(),
          notice: 'Account created! Sign in with your email and password.'
        }
      })
    } catch (err) {
      setError(err.message || 'Unable to create account.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="auth-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={isSignIn ? 'Sign in' : 'Create account'}
    >
      <div className="auth-overlay-panel">
        <Link to="/" className="auth-overlay-close" aria-label="Close dialog">
          ×
        </Link>

        <div className="auth-overlay-copy">
          <div className="eyebrow">{isSignIn ? 'Welcome back' : 'Join us'}</div>
          <h1>{isSignIn ? 'Sign in' : 'Create your account'}</h1>
          <div className="auth-overlay-subtitle">
            <span className="auth-protect-dot" aria-hidden="true" />
            <span>Your information is protected</span>
          </div>
        </div>

        <form className="auth-overlay-form" onSubmit={handleSubmit}>
          {!isConfigured && (
            <div className="auth-overlay-error">
              Database &amp; auth are not configured yet. Add{' '}
              <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>.
            </div>
          )}

          {!isSignIn && (
            <label>
              Full name
              <input
                type="text"
                required
                placeholder="Your name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </label>
          )}

          <label>
            Email
            <input
              type="email"
              required
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </label>

          {!isSignIn && (
            <>
              <label>
                Phone
                <input
                  type="tel"
                  placeholder="+94 77 000 0000"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </label>
              <label>
                Address
                <input
                  type="text"
                  placeholder="Street address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  autoComplete="street-address"
                />
              </label>
              <label>
                City
                <input
                  type="text"
                  placeholder="Colombo"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </label>
            </>
          )}

          <label>
            Password
            <input
              type="password"
              required
              placeholder={isSignIn ? 'Password' : 'Create password (min 6 chars)'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isSignIn ? 'current-password' : 'new-password'}
            />
          </label>

          {!isSignIn && (
            <label>
              Confirm password
              <input
                type="password"
                required
                placeholder="Repeat password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
              />
            </label>
          )}

          {error && <div className="auth-overlay-error">{error}</div>}

          <button
            type="submit"
            className="primary auth-overlay-submit"
            disabled={submitting || !isConfigured}
          >
            {submitting ? 'Please wait...' : isSignIn ? 'Continue' : 'Create Account'}
          </button>

          <div className="auth-overlay-links">
            {isSignIn ? (
              <>
                <span>Don&apos;t have an account?</span>{' '}
                <Link to="/create-account">Register</Link>
              </>
            ) : (
              <>
                <span>Already have an account?</span> <Link to="/signin">Sign in</Link>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}

export default AuthOverlay
