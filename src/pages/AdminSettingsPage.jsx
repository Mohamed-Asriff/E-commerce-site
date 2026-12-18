import { useCallback, useEffect, useState } from 'react'
import AdminLayout from '../components/AdminLayout'
import { ConfirmDialog } from '../components/AdminModal'
import { useAuth } from '../contexts/AuthContext'
import { DEFAULT_STORE_SETTINGS } from '../data/adminSeed'
import {
  exportJsonBackup,
  fetchStoreSettings,
  resetAllAdminData,
  saveStoreSettings
} from '../data/adminStore'

function AdminSettingsPage() {
  const { user } = useAuth()
  const [settings, setSettings] = useState(DEFAULT_STORE_SETTINGS)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [confirmResetOpen, setConfirmResetOpen] = useState(false)

  const loadSettings = useCallback(async () => {
    try {
      const data = await fetchStoreSettings()
      setSettings(data)
      setError('')
    } catch (err) {
      setError(err.message || 'Failed to load store settings.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadSettings()
    }, 0)
    return () => clearTimeout(timer)
  }, [loadSettings])

  const handleSave = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const saved = await saveStoreSettings({
        ...settings,
        defaultLowStockThreshold: Math.max(0, Math.round(Number(settings.defaultLowStockThreshold) || 0))
      })
      setSettings(saved)
      setNotice('Store settings saved to the online database.')
    } catch (err) {
      setError(err.message || 'Failed to save store settings.')
    } finally {
      setSaving(false)
    }
  }

  const handleBackup = async () => {
    setError('')
    try {
      await exportJsonBackup()
      setNotice('Live database JSON backup downloaded.')
    } catch (err) {
      setError(err.message || 'Failed to export backup.')
    }
  }

  const handleResetData = async () => {
    setSaving(true)
    setError('')
    try {
      await resetAllAdminData()
      const refreshed = await fetchStoreSettings()
      setSettings(refreshed)
      setConfirmResetOpen(false)
      setNotice('Database products, orders, customers, and settings restored to default seed data.')
    } catch (err) {
      setError(err.message || 'Failed to reset database data.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminLayout
      eyebrow="Configuration"
      title="Settings"
      subtitle="Configure store profile, default inventory thresholds, backups, and preferences."
    >
      {error && (
        <div className="admin-error">
          <span>{error}</span>
          <button type="button" className="admin-text-link" onClick={loadSettings}>
            Retry
          </button>
        </div>
      )}

      {notice && (
        <div className="admin-success">
          <span>{notice}</span>
          <button type="button" className="admin-notice-close" onClick={() => setNotice('')}>
            ×
          </button>
        </div>
      )}

      {loading ? (
        <div className="admin-card admin-loading-state">
          <div className="admin-spinner" aria-hidden="true" />
          <p>Loading store settings...</p>
        </div>
      ) : (
        <div className="admin-grid">
          <section className="admin-card">
            <div className="admin-card-head">
              <div>
                <h2>Store Profile</h2>
                <p>Basic details shared across the storefront and admin panel.</p>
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

              <button type="submit" className="primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Settings'}
              </button>
            </form>
          </section>

          <div className="admin-stack">
            <section className="admin-card">
              <div className="admin-card-head">
                <div>
                  <h2>Admin Account</h2>
                  <p>Currently signed-in Supabase Auth administrator.</p>
                </div>
              </div>
              <div className="admin-detail-box">
                <p>
                  Email: <strong className="admin-mono">{user?.email || 'Unknown'}</strong>
                </p>
                <p className="admin-subtext" style={{ marginTop: 8 }}>
                  All records are persisted in your shared Supabase PostgreSQL database and
                  protected with Row Level Security (RLS). Changes are immediately visible across
                  all browsers and devices.
                </p>
              </div>
            </section>

            <section className="admin-card">
              <div className="admin-card-head">
                <div>
                  <h2>Data Management</h2>
                  <p>Back up or restore all database records.</p>
                </div>
              </div>
              <div className="admin-actions-vertical">
                <button type="button" className="ghost" onClick={handleBackup} disabled={saving}>
                  Download JSON Backup
                </button>
                <button
                  type="button"
                  className="admin-btn-danger"
                  disabled={saving}
                  onClick={() => setConfirmResetOpen(true)}
                >
                  Reset Demo Data
                </button>
              </div>
            </section>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset database to demo data?"
        message="This will permanently delete all current products, orders, and customers in the shared online database and restore the default sample data for ALL users."
        confirmLabel={saving ? 'Resetting...' : 'Reset database'}
        onConfirm={handleResetData}
        onCancel={() => !saving && setConfirmResetOpen(false)}
      />
    </AdminLayout>
  )
}

export default AdminSettingsPage
