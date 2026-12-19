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
      if (phone && phone.length !== 10) {
        setError('Phone number must be 10 digits (e.g. 0771234567).')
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
      <div className={`auth-overlay-panel ${!isSignIn ? 'auth-overlay-panel--register' : ''}`}>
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

          {!isSignIn ? (
            <>
              <div className="auth-form-row">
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
              </div>

              <div className="auth-form-row">
                <label>
                  Phone
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    pattern="[0-9]{10}"
                    placeholder="077 123 4567"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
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
              </div>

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

              <div className="auth-form-row">
                <label>
                  Password
                  <input
                    type="password"
                    required
                    placeholder="Create password (min 6 chars)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                </label>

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
              </div>
            </>
          ) : (
            <>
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

              <label>
                Password
                <input
                  type="password"
                  required
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
              </label>
            </>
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
