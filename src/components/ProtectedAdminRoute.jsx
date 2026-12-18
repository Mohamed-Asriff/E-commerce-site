import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

function ProtectedAdminRoute({ children }) {
  const { loading, isAuthenticated, isAdmin, isConfigured } = useAuth()

  if (!isConfigured) {
    return <Navigate to="/admin" replace />
  }

  if (loading) {
    return (
      <div className="admin-auth-loading">
        <div className="admin-spinner" aria-hidden="true" />
        <p>Verifying admin session...</p>
      </div>
    )
  }

  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/admin" replace />
  }

  return children
}

export default ProtectedAdminRoute
