import { useCallback, useEffect, useMemo, useState } from 'react'
import AdminLayout from '../components/AdminLayout'
import AdminModal, { ConfirmDialog } from '../components/AdminModal'
import { CUSTOMER_SEGMENTS, CUSTOMER_STATUSES, DEFAULT_STORE_SETTINGS } from '../data/adminSeed'
import {
  createCustomer,
  deleteCustomer,
  exportToCsv,
  fetchCustomers,
  fetchOrders,
  fetchStoreSettings,
  formatCurrency,
  subscribeToTable,
  updateCustomer
} from '../data/adminStore'

function emptyCustomerForm() {
  return {
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    segment: 'New',
    status: 'Active',
    notes: ''
  }
}

function getInitials(name) {
  return String(name || '?')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('')
}

function AdminCustomersPage() {
  const [settings, setSettings] = useState(DEFAULT_STORE_SETTINGS)
  const [customers, setCustomers] = useState([])
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [segmentFilter, setSegmentFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')

  const [formOpen, setFormOpen] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState(null)
  const [form, setForm] = useState(emptyCustomerForm)
  const [formError, setFormError] = useState('')

  const [profileCustomer, setProfileCustomer] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [notice, setNotice] = useState('')

  const loadData = useCallback(async () => {
    try {
      const [custData, ordData, setData] = await Promise.all([
        fetchCustomers(),
        fetchOrders(),
        fetchStoreSettings()
      ])
      setCustomers(custData)
      setOrders(ordData)
      setSettings(setData)
      setError('')
    } catch (err) {
      setError(err.message || 'Failed to load customers from database.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData()
    }, 0)
    const unsubs = [
      subscribeToTable('customers', loadData),
      subscribeToTable('orders', loadData)
    ]
    return () => {
      clearTimeout(timer)
      unsubs.forEach((unsub) => unsub())
    }
  }, [loadData])

  const customerMetrics = useMemo(() => {
    const map = new Map()
    customers.forEach((customer) => {
      const matched = orders.filter(
        (order) =>
          (order.email && order.email.toLowerCase() === customer.email.toLowerCase()) ||
          order.customer.toLowerCase() === customer.fullName.toLowerCase()
      )
      const totalSpend = matched
        .filter((o) => o.status !== 'Cancelled')
        .reduce((sum, o) => sum + Number(o.total || 0), 0)
      map.set(customer.id, { orders: matched, orderCount: matched.length, totalSpend })
    })
    return map
  }, [customers, orders])

  const stats = useMemo(() => {
    const active = customers.filter((c) => c.status === 'Active').length
    const vip = customers.filter((c) => c.segment === 'VIP').length
    const blocked = customers.filter((c) => c.status === 'Blocked').length
    const lifetimeValue = Array.from(customerMetrics.values()).reduce(
      (sum, m) => sum + m.totalSpend,
      0
    )
    return { active, vip, blocked, lifetimeValue }
  }, [customers, customerMetrics])

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase()
    return customers.filter((customer) => {
      const matchesQuery =
        !query ||
        customer.fullName.toLowerCase().includes(query) ||
        customer.email.toLowerCase().includes(query) ||
        customer.phone.toLowerCase().includes(query) ||
        customer.city.toLowerCase().includes(query)
      const matchesSegment = segmentFilter === 'All' || customer.segment === segmentFilter
      const matchesStatus = statusFilter === 'All' || customer.status === statusFilter
      return matchesQuery && matchesSegment && matchesStatus
    })
  }, [customers, search, segmentFilter, statusFilter])

  const openCreateModal = () => {
    setEditingCustomer(null)
    setForm(emptyCustomerForm())
    setFormError('')
    setFormOpen(true)
  }

  const openEditModal = (customer) => {
    setEditingCustomer(customer)
    setForm({
      fullName: customer.fullName,
      email: customer.email,
      phone: customer.phone,
      address: customer.address,
      city: customer.city,
      segment: customer.segment,
      status: customer.status,
      notes: customer.notes || ''
    })
    setFormError('')
    setFormOpen(true)
  }

  const handleSaveCustomer = async (event) => {
    event.preventDefault()

    const fullName = form.fullName.trim()
    const email = form.email.trim().toLowerCase()
    if (!fullName || !email) {
      setFormError('Full name and email are required.')
      return
    }

    const payload = {
      fullName,
      email,
      phone: form.phone.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      segment: form.segment,
      status: form.status,
      notes: form.notes.trim()
    }

    setSaving(true)
    setFormError('')
    try {
      if (editingCustomer) {
        const updated = await updateCustomer(editingCustomer.id, payload)
        setCustomers((current) => current.map((c) => (c.id === updated.id ? updated : c)))
        setNotice(`Updated customer "${updated.fullName}" in the database.`)
      } else {
        const created = await createCustomer({
          ...payload,
          joinedAt: new Date().toISOString().slice(0, 10)
        })
        setCustomers((current) => [created, ...current])
        setNotice(`Added customer "${created.fullName}" to the database.`)
      }
      setFormOpen(false)
      setEditingCustomer(null)
    } catch (err) {
      setFormError(err.message || 'Unable to save customer.')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleStatus = async (customer) => {
    const nextStatus = customer.status === 'Active' ? 'Blocked' : 'Active'
    setError('')
    try {
      const updated = await updateCustomer(customer.id, { status: nextStatus })
      setCustomers((current) => current.map((c) => (c.id === updated.id ? updated : c)))
      setNotice(`${updated.fullName} marked as ${nextStatus}.`)
    } catch (err) {
      setError(err.message || 'Failed to update customer status.')
    }
  }

  const handleDeleteCustomer = async () => {
    if (!deleteTarget) return
    setSaving(true)
    setError('')
    try {
      await deleteCustomer(deleteTarget.id)
      setCustomers((current) => current.filter((c) => c.id !== deleteTarget.id))
      if (profileCustomer?.id === deleteTarget.id) {
        setProfileCustomer(null)
      }
      setNotice(`Removed "${deleteTarget.fullName}" from customers.`)
      setDeleteTarget(null)
    } catch (err) {
      setError(err.message || 'Failed to delete customer.')
    } finally {
      setSaving(false)
    }
  }

  const handleExport = () => {
    exportToCsv(
      `eltronics-customers-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'ID',
        'Full Name',
        'Email',
        'Phone',
        'City',
        'Address',
        'Segment',
        'Status',
        'Orders',
        'Total Spend',
        'Joined',
        'Notes'
      ],
      filteredCustomers.map((c) => {
        const meta = customerMetrics.get(c.id) || { orderCount: 0, totalSpend: 0 }
        return [
          c.id,
          c.fullName,
          c.email,
          c.phone,
          c.city,
          c.address,
          c.segment,
          c.status,
          meta.orderCount,
          meta.totalSpend,
          c.joinedAt,
          c.notes
        ]
      })
    )
    setNotice(`Exported ${filteredCustomers.length} customer(s) to CSV.`)
  }

  return (
    <AdminLayout
      eyebrow="CRM"
      title="Customers"
      subtitle="Shared online customer directory — synced securely across all admin sessions."
      actions={
        <>
          <button type="button" className="ghost" onClick={handleExport} disabled={loading}>
            Export CSV
          </button>
          <button type="button" className="primary" onClick={openCreateModal} disabled={loading}>
            + Add Customer
          </button>
        </>
      }
    >
      <section className="admin-stats">
        <article className="admin-stat-card">
          <div className="admin-stat-label">Total Customers</div>
          <strong className="admin-stat-value">{customers.length}</strong>
          <span className="admin-stat-meta">{stats.active} active accounts</span>
        </article>
        <article className="admin-stat-card">
          <div className="admin-stat-label">VIP Customers</div>
          <strong className="admin-stat-value">{stats.vip}</strong>
          <span className="admin-stat-meta">High-value repeat buyers</span>
        </article>
        <article className="admin-stat-card">
          <div className="admin-stat-label">Blocked Accounts</div>
          <strong className="admin-stat-value">{stats.blocked}</strong>
          <span className="admin-stat-meta">Restricted from dispatch</span>
        </article>
        <article className="admin-stat-card">
          <div className="admin-stat-label">Customer Spend</div>
          <strong className="admin-stat-value">
            {formatCurrency(stats.lifetimeValue, settings.currency)}
          </strong>
          <span className="admin-stat-meta">Matched non-cancelled orders</span>
        </article>
      </section>

      {error && (
        <div className="admin-error">
          <span>{error}</span>
          <button type="button" className="admin-text-link" onClick={loadData}>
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

      <section className="admin-card admin-card--wide">
        <div className="admin-toolbar">
          <input
            type="search"
            className="admin-search-input"
            placeholder="Search by name, email, phone, or city..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <select
            className="admin-filter-select"
            value={segmentFilter}
            onChange={(event) => setSegmentFilter(event.target.value)}
            aria-label="Filter by segment"
          >
            <option value="All">All segments</option>
            {CUSTOMER_SEGMENTS.map((seg) => (
              <option key={seg} value={seg}>
                {seg}
              </option>
            ))}
          </select>
          <select
            className="admin-filter-select"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter by status"
          >
            <option value="All">All statuses</option>
            {CUSTOMER_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="admin-loading-state">
            <div className="admin-spinner" aria-hidden="true" />
            <p>Loading customers from database...</p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Contact</th>
                  <th>Orders</th>
                  <th>Total Spend</th>
                  <th>Segment</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="admin-table-empty">
                      No customers match your current filters.
                    </td>
                  </tr>
                ) : (
                  filteredCustomers.map((customer) => {
                    const meta = customerMetrics.get(customer.id) || {
                      orderCount: 0,
                      totalSpend: 0
                    }
                    return (
                      <tr key={customer.id}>
                        <td>
                          <div className="admin-product-cell">
                            <div className="admin-customer-avatar">
                              {getInitials(customer.fullName)}
                            </div>
                            <div>
                              <strong>{customer.fullName}</strong>
                              <div className="admin-subtext">
                                {customer.city || 'No city'} · Joined {customer.joinedAt}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div>{customer.email}</div>
                          <div className="admin-subtext">{customer.phone || '—'}</div>
                        </td>
                        <td className="admin-mono">{meta.orderCount}</td>
                        <td className="admin-mono">
                          {formatCurrency(meta.totalSpend, settings.currency)}
                        </td>
                        <td>
                          <span
                            className={`admin-pill ${
                              customer.segment === 'VIP'
                                ? 'admin-pill--info'
                                : customer.segment === 'New'
                                ? 'admin-pill--warn'
                                : 'admin-pill--neutral'
                            }`}
                          >
                            {customer.segment}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`admin-pill ${
                              customer.status === 'Active'
                                ? 'admin-pill--success'
                                : 'admin-pill--danger'
                            }`}
                          >
                            {customer.status}
                          </span>
                        </td>
                        <td>
                          <div className="admin-actions">
                            <button
                              type="button"
                              className="ghost small"
                              onClick={() => setProfileCustomer(customer)}
                            >
                              Profile
                            </button>
                            <button
                              type="button"
                              className="ghost small"
                              onClick={() => openEditModal(customer)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="ghost small"
                              onClick={() => handleToggleStatus(customer)}
                            >
                              {customer.status === 'Active' ? 'Block' : 'Unblock'}
                            </button>
                            <button
                              type="button"
                              className="ghost small admin-action-danger"
                              onClick={() => setDeleteTarget(customer)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <AdminModal
        open={formOpen}
        title={editingCustomer ? 'Edit Customer' : 'Add Customer'}
        subtitle="Keep customer contact information and segment tags accurate."
        onClose={() => !saving && setFormOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="ghost"
              disabled={saving}
              onClick={() => setFormOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" form="customer-form" className="primary" disabled={saving}>
              {saving ? 'Saving...' : editingCustomer ? 'Save Changes' : 'Add Customer'}
            </button>
          </>
        }
      >
        <form id="customer-form" className="admin-form" onSubmit={handleSaveCustomer}>
          {formError && <div className="admin-error">{formError}</div>}
          <div className="admin-form-grid">
            <label>
              Full name *
              <input
                required
                value={form.fullName}
                onChange={(e) => setForm((c) => ({ ...c, fullName: e.target.value }))}
              />
            </label>
            <label>
              Email *
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm((c) => ({ ...c, email: e.target.value }))}
              />
            </label>
            <label>
              Phone
              <input
                value={form.phone}
                onChange={(e) => setForm((c) => ({ ...c, phone: e.target.value }))}
              />
            </label>
            <label>
              City
              <input
                value={form.city}
                onChange={(e) => setForm((c) => ({ ...c, city: e.target.value }))}
              />
            </label>
            <label>
              Segment
              <select
                value={form.segment}
                onChange={(e) => setForm((c) => ({ ...c, segment: e.target.value }))}
              >
                {CUSTOMER_SEGMENTS.map((seg) => (
                  <option key={seg} value={seg}>
                    {seg}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Status
              <select
                value={form.status}
                onChange={(e) => setForm((c) => ({ ...c, status: e.target.value }))}
              >
                {CUSTOMER_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Address
            <input
              value={form.address}
              onChange={(e) => setForm((c) => ({ ...c, address: e.target.value }))}
            />
          </label>
          <label>
            Notes
            <textarea
              rows="3"
              value={form.notes}
              onChange={(e) => setForm((c) => ({ ...c, notes: e.target.value }))}
              placeholder="VIP preferences, delivery instructions, follow-up notes..."
            />
          </label>
        </form>
      </AdminModal>

      <AdminModal
        open={Boolean(profileCustomer)}
        title={profileCustomer?.fullName || 'Customer Profile'}
        subtitle={
          profileCustomer ? `Customer #${profileCustomer.id} · Joined ${profileCustomer.joinedAt}` : ''
        }
        onClose={() => setProfileCustomer(null)}
        footer={
          <>
            <button
              type="button"
              className="ghost"
              onClick={() => {
                const target = profileCustomer
                setProfileCustomer(null)
                openEditModal(target)
              }}
            >
              Edit Profile
            </button>
            <button type="button" className="primary" onClick={() => setProfileCustomer(null)}>
              Close
            </button>
          </>
        }
      >
        {profileCustomer && (
          <div className="admin-detail-grid">
            <div className="admin-detail-box">
              <h3>Contact Info</h3>
              <p>{profileCustomer.email}</p>
              <p>{profileCustomer.phone || 'No phone'}</p>
              <p className="admin-subtext">{profileCustomer.address || 'No address saved'}</p>
              <p className="admin-subtext">{profileCustomer.city}</p>
            </div>
            <div className="admin-detail-box">
              <h3>Account Summary</h3>
              <p>
                Segment: <strong>{profileCustomer.segment}</strong>
              </p>
              <p>
                Status: <strong>{profileCustomer.status}</strong>
              </p>
              <p>
                Total spend:{' '}
                <strong className="admin-mono">
                  {formatCurrency(
                    customerMetrics.get(profileCustomer.id)?.totalSpend || 0,
                    settings.currency
                  )}
                </strong>
              </p>
            </div>
            {profileCustomer.notes && (
              <div className="admin-detail-box admin-detail-box--full">
                <h3>Notes</h3>
                <p>{profileCustomer.notes}</p>
              </div>
            )}
            <div className="admin-detail-box admin-detail-box--full">
              <h3>Order History</h3>
              {(customerMetrics.get(profileCustomer.id)?.orders || []).length === 0 ? (
                <p className="admin-subtext">No orders linked to this customer yet.</p>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Order</th>
                        <th>Item</th>
                        <th>Total</th>
                        <th>Status</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customerMetrics.get(profileCustomer.id).orders.map((order) => (
                        <tr key={order.id}>
                          <td className="admin-mono">#{order.id}</td>
                          <td>
                            {order.itemName} × {order.quantity}
                          </td>
                          <td className="admin-mono">
                            {formatCurrency(order.total, settings.currency)}
                          </td>
                          <td>{order.status}</td>
                          <td>{order.date}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete customer"
        message={`Are you sure you want to remove "${deleteTarget?.fullName}" from your customer directory?`}
        confirmLabel={saving ? 'Deleting...' : 'Delete customer'}
        onConfirm={handleDeleteCustomer}
        onCancel={() => !saving && setDeleteTarget(null)}
      />
    </AdminLayout>
  )
}

export default AdminCustomersPage
