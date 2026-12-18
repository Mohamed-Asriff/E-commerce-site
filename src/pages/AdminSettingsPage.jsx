import { useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import AdminLayout from '../components/AdminLayout'
import { ConfirmDialog } from '../components/AdminModal'
import { adminCredentials } from '../data/adminSeed'
import {
  exportJsonBackup,
  loadAdminSettings,
  resetAllAdminData,
  saveAdminSettings
} from '../data/adminStore'

function AdminSettingsPage() {
  const [settings, setSettings] = useState(() => loadAdminSettings())
  const [notice, setNotice] = useState('')
  const [confirmResetOpen, setConfirmResetOpen] = useState(false)

  const isAuthenticated = useMemo(() => localStorage.getItem('admin-auth') === 'true', [])

  if (!isAuthenticated) {
    return <Navigate to="/admin" replace />
  }

  const handleSave = (event) => {
    event.preventDefault()
    saveAdminSettings({
      ...settings,
      defaultLowStockThreshold: Math.max(0, Math.round(Number(settings.defaultLowStockThreshold) || 0))
    })
    setNotice('Store settings saved successfully.')
  }

  const handleResetData = () => {
    resetAllAdminData()
    setSettings(loadAdminSettings())
    setConfirmResetOpen(false)
    setNotice('Demo products, orders, customers, and settings restored to defaults.')
  }

  return (
    <AdminLayout
      eyebrow="Configuration"
      title="Settings"
      subtitle="Configure store profile, default inventory thresholds, backups, and preferences."
    >
      {notice && (
        <div className="admin-success">
          <span>{notice}</span>
          <button type="button" className="admin-notice-close" onClick={() => setNotice('')}>
            ×
          </button>
        </div>
      )}

      <div className="admin-grid">
        <section className="admin-card">
          <div className="admin-card-head">
            <div>
              <h2>Store Profile</h2>
              <p>Basic details used across the Eltronics admin panel.</p>
            </div>
          </div>

          <form className="admin-form" onSubmit={handleSave}>
            <label>
              Store name
              <input
                value={settings.storeName}
                onChange={(e) => setSettings((s) => ({ ...s, storeName: e.target.value }))}
              />
            </label>
            <label>
              Support email
              <input
                type="email"
                value={settings.supportEmail}
                onChange={(e) => setSettings((s) => ({ ...s, supportEmail: e.target.value }))}
              />
            </label>
            <div className="admin-form-grid">
              <label>
                Contact phone
                <input
                  value={settings.contactPhone}
                  onChange={(e) => setSettings((s) => ({ ...s, contactPhone: e.target.value }))}
                />
              </label>
              <label>
                Currency label
                <input
                  value={settings.currency}
                  onChange={(e) => setSettings((s) => ({ ...s, currency: e.target.value }))}
                />
              </label>
            </div>
            <label>
              Default low-stock threshold
              <input
                type="number"
                min="0"
                value={settings.defaultLowStockThreshold}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, defaultLowStockThreshold: e.target.value }))
                }
              />
            </label>

            <label className="admin-checkbox">
              <input
                type="checkbox"
                checked={Boolean(settings.lowStockAlerts)}
                onChange={(e) => setSettings((s) => ({ ...s, lowStockAlerts: e.target.checked }))}
              />
              <span>Highlight low-stock alerts on dashboard and sidebar</span>
            </label>
            <label className="admin-checkbox">
              <input
                type="checkbox"
                checked={Boolean(settings.orderAlerts)}
                onChange={(e) => setSettings((s) => ({ ...s, orderAlerts: e.target.checked }))}
              />
              <span>Show pending order badge in sidebar navigation</span>
            </label>

            <button type="submit" className="primary">
              Save Settings
            </button>
          </form>
        </section>

        <div className="admin-stack">
          <section className="admin-card">
            <div className="admin-card-head">
              <div>
                <h2>Admin Account</h2>
                <p>Currently signed-in administrator profile.</p>
              </div>
            </div>
            <div className="admin-detail-box">
              <p>
                Email: <strong className="admin-mono">{adminCredentials.email}</strong>
              </p>
              <p className="admin-subtext" style={{ marginTop: 8 }}>
                Authentication and CRUD records are stored locally in your browser via{' '}
                <code>localStorage</code> for this front-end demo. Connect a backend API + hashed
                credentials before deploying to production.
              </p>
            </div>
          </section>

          <section className="admin-card">
            <div className="admin-card-head">
              <div>
                <h2>Data Management</h2>
                <p>Back up or restore all store records.</p>
              </div>
            </div>
            <div className="admin-actions-vertical">
              <button
                type="button"
                className="ghost"
                onClick={() => {
                  exportJsonBackup()
                  setNotice('JSON backup downloaded.')
                }}
              >
                Download JSON Backup
              </button>
              <button
                type="button"
                className="admin-btn-danger"
                onClick={() => setConfirmResetOpen(true)}
              >
                Reset Demo Data
              </button>
            </div>
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset all demo data?"
        message="This will replace all current products, orders, customers, and settings in localStorage with the original seed data."
        confirmLabel="Reset data"
        onConfirm={handleResetData}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </AdminLayout>
  )
}

export default AdminSettingsPage
