import { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import AdminLayout from '../components/AdminLayout'
import AdminModal, { ConfirmDialog } from '../components/AdminModal'
import { ORDER_STATUSES, PAYMENT_STATUSES, initialOrders } from '../data/adminSeed'
import {
  computeStockStatus,
  exportToCsv,
  formatCurrency,
  loadAdminCustomers,
  loadAdminOrders,
  loadAdminProducts,
  loadAdminSettings,
  saveAdminOrders,
  saveAdminProducts
} from '../data/adminStore'

function orderStatusClass(status) {
  switch (status) {
    case 'Delivered':
      return 'admin-pill--success'
    case 'Shipped':
    case 'Processing':
      return 'admin-pill--info'
    case 'Pending':
      return 'admin-pill--warn'
    case 'Cancelled':
      return 'admin-pill--danger'
    default:
      return 'admin-pill--neutral'
  }
}

function paymentStatusClass(status) {
  switch (status) {
    case 'Paid':
      return 'admin-pill--success'
    case 'Pending':
      return 'admin-pill--warn'
    case 'Refunded':
      return 'admin-pill--danger'
    default:
      return 'admin-pill--neutral'
  }
}

function AdminOrdersPage() {
  const settings = useMemo(() => loadAdminSettings(), [])
  const [orders, setOrders] = useState(() => loadAdminOrders(initialOrders))
  const [products, setProducts] = useState(() => loadAdminProducts())
  const customers = useMemo(() => loadAdminCustomers(), [])

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [paymentFilter, setPaymentFilter] = useState('All')

  const [selectedOrder, setSelectedOrder] = useState(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [createForm, setCreateForm] = useState({
    customer: '',
    email: '',
    contactNumber: '',
    shippingAddress: '',
    productId: '',
    quantity: '1',
    status: 'Pending',
    paymentStatus: 'Pending',
    notes: '',
    deductStock: true
  })
  const [formError, setFormError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [notice, setNotice] = useState('')

  const isAuthenticated = useMemo(() => localStorage.getItem('admin-auth') === 'true', [])

  useEffect(() => {
    saveAdminOrders(orders)
  }, [orders])

  useEffect(() => {
    saveAdminProducts(products)
  }, [products])

  const stats = useMemo(() => {
    const pending = orders.filter((o) => o.status === 'Pending').length
    const processing = orders.filter((o) => o.status === 'Processing').length
    const shipped = orders.filter((o) => o.status === 'Shipped').length
    const delivered = orders.filter((o) => o.status === 'Delivered').length
    const revenue = orders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + Number(o.total || 0), 0)
    return { pending, processing, shipped, delivered, revenue }
  }, [orders])

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase()
    return [...orders]
      .filter((order) => {
        const matchesQuery =
          !query ||
          String(order.id).includes(query) ||
          order.customer.toLowerCase().includes(query) ||
          order.email.toLowerCase().includes(query) ||
          order.itemName.toLowerCase().includes(query) ||
          order.contactNumber.toLowerCase().includes(query)
        const matchesStatus = statusFilter === 'All' || order.status === statusFilter
        const matchesPayment = paymentFilter === 'All' || order.paymentStatus === paymentFilter
        return matchesQuery && matchesStatus && matchesPayment
      })
      .sort((a, b) => String(b.date).localeCompare(String(a.date)) || Number(b.id) - Number(a.id))
  }, [orders, search, statusFilter, paymentFilter])

  if (!isAuthenticated) {
    return <Navigate to="/admin" replace />
  }

  const updateOrderField = (orderId, patch) => {
    setOrders((current) =>
      current.map((order) => (order.id === orderId ? { ...order, ...patch } : order))
    )
    setSelectedOrder((current) => (current && current.id === orderId ? { ...current, ...patch } : current))
  }

  const handleOpenCreate = () => {
    const firstProduct = products[0]
    setCreateForm({
      customer: '',
      email: '',
      contactNumber: '',
      shippingAddress: '',
      productId: firstProduct ? String(firstProduct.id) : '',
      quantity: '1',
      status: 'Pending',
      paymentStatus: 'Pending',
      notes: '',
      deductStock: true
    })
    setFormError('')
    setCreateOpen(true)
  }

  const handlePickCustomer = (event) => {
    const chosen = customers.find((c) => String(c.id) === event.target.value)
    if (!chosen) return
    setCreateForm((current) => ({
      ...current,
      customer: chosen.fullName,
      email: chosen.email,
      contactNumber: chosen.phone,
      shippingAddress: chosen.address
    }))
  }

  const selectedProduct = products.find((p) => String(p.id) === String(createForm.productId))
  const computedTotal = selectedProduct
    ? Number(selectedProduct.price) * Math.max(1, Number(createForm.quantity) || 1)
    : 0

  const handleCreateOrder = (event) => {
    event.preventDefault()

    if (!createForm.customer.trim()) {
      setFormError('Customer name is required.')
      return
    }
    if (!selectedProduct) {
      setFormError('Please select a product for this order.')
      return
    }

    const quantity = Math.max(1, Math.round(Number(createForm.quantity) || 1))
    const nextId =
      orders.reduce((max, order) => Math.max(max, Number(order.id) || 1000), 1000) + 1

    const newOrder = {
      id: nextId,
      customer: createForm.customer.trim(),
      email: createForm.email.trim(),
      contactNumber: createForm.contactNumber.trim(),
      shippingAddress: createForm.shippingAddress.trim(),
      itemName: selectedProduct.name,
      quantity,
      total: Number((selectedProduct.price * quantity).toFixed(2)),
      status: createForm.status,
      paymentStatus: createForm.paymentStatus,
      date: new Date().toISOString().slice(0, 10),
      notes: createForm.notes.trim()
    }

    setOrders((current) => [newOrder, ...current])

    if (createForm.deductStock) {
      setProducts((current) =>
        current.map((p) => {
          if (p.id !== selectedProduct.id) return p
          const nextStock = Math.max(0, Number(p.stock || 0) - quantity)
          return {
            ...p,
            stock: nextStock,
            stockStatus: computeStockStatus(nextStock, p.lowStockThreshold)
          }
        })
      )
    }

    setCreateOpen(false)
    setNotice(`Created order #${nextId} for ${newOrder.customer}.`)
  }

  const handleDeleteOrder = () => {
    if (!deleteTarget) return
    setOrders((current) => current.filter((o) => o.id !== deleteTarget.id))
    if (selectedOrder?.id === deleteTarget.id) {
      setSelectedOrder(null)
    }
    setNotice(`Deleted order #${deleteTarget.id}.`)
    setDeleteTarget(null)
  }

  const handleExport = () => {
    exportToCsv(
      `eltronics-orders-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Order ID', 'Date', 'Customer', 'Email', 'Phone', 'Item', 'Quantity', 'Total', 'Status', 'Payment', 'Address', 'Notes'],
      filteredOrders.map((o) => [
        o.id,
        o.date,
        o.customer,
        o.email,
        o.contactNumber,
        o.itemName,
        o.quantity,
        o.total,
        o.status,
        o.paymentStatus,
        o.shippingAddress,
        o.notes
      ])
    )
    setNotice(`Exported ${filteredOrders.length} order(s) to CSV.`)
  }

  return (
    <AdminLayout
      eyebrow="Sales & Fulfillment"
      title="Order Management"
      subtitle="Track order statuses, manage payments, inspect shipping details, and create manual orders."
      pendingOrdersCount={stats.pending + stats.processing}
      actions={
        <>
          <button type="button" className="ghost" onClick={handleExport}>
            Export CSV
          </button>
          <button type="button" className="primary" onClick={handleOpenCreate}>
            + New Order
          </button>
        </>
      }
    >
      <section className="admin-stats">
        <article className="admin-stat-card">
          <div className="admin-stat-label">Revenue (Active)</div>
          <strong className="admin-stat-value">
            {formatCurrency(stats.revenue, settings.currency)}
          </strong>
          <span className="admin-stat-meta">Excludes cancelled orders</span>
        </article>
        <article className="admin-stat-card">
          <div className="admin-stat-label">Pending / Processing</div>
          <strong className="admin-stat-value">{stats.pending + stats.processing}</strong>
          <span className="admin-stat-meta">
            {stats.pending} pending · {stats.processing} processing
          </span>
        </article>
        <article className="admin-stat-card">
          <div className="admin-stat-label">Shipped</div>
          <strong className="admin-stat-value">{stats.shipped}</strong>
          <span className="admin-stat-meta">Currently in transit</span>
        </article>
        <article className="admin-stat-card">
          <div className="admin-stat-label">Delivered</div>
          <strong className="admin-stat-value">{stats.delivered}</strong>
          <span className="admin-stat-meta">Completed orders</span>
        </article>
      </section>

      {notice && (
        <div className="admin-success">
          <span>{notice}</span>
          <button type="button" className="admin-notice-close" onClick={() => setNotice('')}>
            ×
          </button>
        </div>
      )}

      <section className="admin-card admin-card--wide">
        <div className="admin-status-tabs" role="tablist" aria-label="Filter orders by status">
          {['All', ...ORDER_STATUSES].map((status) => {
            const count =
              status === 'All'
                ? orders.length
                : orders.filter((o) => o.status === status).length
            return (
              <button
                key={status}
                type="button"
                className={`admin-tab-pill ${statusFilter === status ? 'is-active' : ''}`}
                onClick={() => setStatusFilter(status)}
              >
                {status} <span>{count}</span>
              </button>
            )
          })}
        </div>

        <div className="admin-toolbar">
          <input
            type="search"
            className="admin-search-input"
            placeholder="Search by order #, customer, email, phone, or item..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <select
            className="admin-filter-select"
            value={paymentFilter}
            onChange={(event) => setPaymentFilter(event.target.value)}
            aria-label="Filter by payment status"
          >
            <option value="All">All payments</option>
            {PAYMENT_STATUSES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Item &amp; Qty</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan="7" className="admin-table-empty">
                    No orders match your current filters.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong className="admin-mono">#{order.id}</strong>
                      <div className="admin-subtext">{order.date}</div>
                    </td>
                    <td>
                      <strong>{order.customer}</strong>
                      <div className="admin-subtext">{order.contactNumber || order.email}</div>
                    </td>
                    <td>
                      <div>{order.itemName}</div>
                      <div className="admin-subtext">Qty: {order.quantity}</div>
                    </td>
                    <td className="admin-mono">
                      {formatCurrency(order.total, settings.currency)}
                    </td>
                    <td>
                      <select
                        className={`admin-inline-select ${paymentStatusClass(order.paymentStatus)}`}
                        value={order.paymentStatus}
                        aria-label={`Payment status for order ${order.id}`}
                        onChange={(event) => {
                          updateOrderField(order.id, { paymentStatus: event.target.value })
                          setNotice(`Order #${order.id} payment marked as ${event.target.value}.`)
                        }}
                      >
                        {PAYMENT_STATUSES.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select
                        className={`admin-inline-select ${orderStatusClass(order.status)}`}
                        value={order.status}
                        aria-label={`Order status for order ${order.id}`}
                        onChange={(event) => {
                          updateOrderField(order.id, { status: event.target.value })
                          setNotice(`Order #${order.id} status updated to ${event.target.value}.`)
                        }}
                      >
                        {ORDER_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <div className="admin-actions">
                        <button
                          type="button"
                          className="ghost small"
                          onClick={() => setSelectedOrder(order)}
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          className="ghost small admin-action-danger"
                          onClick={() => setDeleteTarget(order)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <AdminModal
        open={Boolean(selectedOrder)}
        title={selectedOrder ? `Order #${selectedOrder.id}` : 'Order Details'}
        subtitle={selectedOrder ? `Placed on ${selectedOrder.date}` : ''}
        onClose={() => setSelectedOrder(null)}
        footer={
          <>
            <button type="button" className="ghost" onClick={() => window.print()}>
              Print Invoice
            </button>
            <button type="button" className="primary" onClick={() => setSelectedOrder(null)}>
              Done
            </button>
          </>
        }
      >
        {selectedOrder && (
          <div className="admin-detail-grid">
            <div className="admin-detail-box">
              <h3>Customer</h3>
              <p><strong>{selectedOrder.customer}</strong></p>
              <p>{selectedOrder.email || 'No email recorded'}</p>
              <p>{selectedOrder.contactNumber || 'No phone recorded'}</p>
              <p className="admin-subtext">{selectedOrder.shippingAddress || 'No shipping address'}</p>
            </div>
            <div className="admin-detail-box">
              <h3>Summary</h3>
              <p>{selectedOrder.itemName}</p>
              <p>Quantity: <strong>{selectedOrder.quantity}</strong></p>
              <p>
                Total:{' '}
                <strong className="admin-mono">
                  {formatCurrency(selectedOrder.total, settings.currency)}
                </strong>
              </p>
            </div>
            <div className="admin-detail-box admin-detail-box--full">
              <h3>Fulfillment &amp; Notes</h3>
              <div className="admin-form-grid">
                <label>
                  Order status
                  <select
                    value={selectedOrder.status}
                    onChange={(event) =>
                      updateOrderField(selectedOrder.id, { status: event.target.value })
                    }
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Payment status
                  <select
                    value={selectedOrder.paymentStatus}
                    onChange={(event) =>
                      updateOrderField(selectedOrder.id, { paymentStatus: event.target.value })
                    }
                  >
                    {PAYMENT_STATUSES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label style={{ marginTop: 12 }}>
                Shipping address
                <input
                  value={selectedOrder.shippingAddress}
                  onChange={(event) =>
                    updateOrderField(selectedOrder.id, { shippingAddress: event.target.value })
                  }
                />
              </label>
              <label style={{ marginTop: 12 }}>
                Internal notes
                <textarea
                  rows="3"
                  value={selectedOrder.notes}
                  onChange={(event) =>
                    updateOrderField(selectedOrder.id, { notes: event.target.value })
                  }
                  placeholder="Courier tracking, packing instructions, etc."
                />
              </label>
            </div>
          </div>
        )}
      </AdminModal>

      <AdminModal
        open={createOpen}
        title="Create Manual Order"
        subtitle="Record a phone, walk-in, or WhatsApp order."
        onClose={() => setCreateOpen(false)}
        footer={
          <>
            <button type="button" className="ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="create-order-form" className="primary">
              Create Order
            </button>
          </>
        }
      >
        <form id="create-order-form" className="admin-form" onSubmit={handleCreateOrder}>
          {formError && <div className="admin-error">{formError}</div>}

          <label>
            Prefill from existing customer (optional)
            <select defaultValue="" onChange={handlePickCustomer}>
              <option value="">— Select customer —</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName} ({c.email})
                </option>
              ))}
            </select>
          </label>

          <div className="admin-form-grid">
            <label>
              Customer name *
              <input
                required
                value={createForm.customer}
                onChange={(e) => setCreateForm((c) => ({ ...c, customer: e.target.value }))}
              />
            </label>
            <label>
              Email
              <input
                type="email"
                value={createForm.email}
                onChange={(e) => setCreateForm((c) => ({ ...c, email: e.target.value }))}
              />
            </label>
            <label>
              Contact number
              <input
                value={createForm.contactNumber}
                onChange={(e) => setCreateForm((c) => ({ ...c, contactNumber: e.target.value }))}
              />
            </label>
            <label>
              Shipping address
              <input
                value={createForm.shippingAddress}
                onChange={(e) => setCreateForm((c) => ({ ...c, shippingAddress: e.target.value }))}
              />
            </label>
            <label>
              Product *
              <select
                value={createForm.productId}
                onChange={(e) => setCreateForm((c) => ({ ...c, productId: e.target.value }))}
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {formatCurrency(p.price, settings.currency)} ({p.stock} left)
                  </option>
                ))}
              </select>
            </label>
            <label>
              Quantity *
              <input
                required
                type="number"
                min="1"
                value={createForm.quantity}
                onChange={(e) => setCreateForm((c) => ({ ...c, quantity: e.target.value }))}
              />
            </label>
            <label>
              Order status
              <select
                value={createForm.status}
                onChange={(e) => setCreateForm((c) => ({ ...c, status: e.target.value }))}
              >
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Payment status
              <select
                value={createForm.paymentStatus}
                onChange={(e) => setCreateForm((c) => ({ ...c, paymentStatus: e.target.value }))}
              >
                {PAYMENT_STATUSES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="admin-checkbox">
            <input
              type="checkbox"
              checked={createForm.deductStock}
              onChange={(e) => setCreateForm((c) => ({ ...c, deductStock: e.target.checked }))}
            />
            <span>Automatically deduct ordered quantity from product inventory</span>
          </label>

          <label>
            Notes
            <textarea
              rows="2"
              value={createForm.notes}
              onChange={(e) => setCreateForm((c) => ({ ...c, notes: e.target.value }))}
              placeholder="Delivery instructions or payment reference..."
            />
          </label>

          <div className="admin-note">
            <strong>Estimated order total:</strong>{' '}
            <span className="admin-mono">{formatCurrency(computedTotal, settings.currency)}</span>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete order"
        message={`Are you sure you want to delete order #${deleteTarget?.id} for ${deleteTarget?.customer}?`}
        confirmLabel="Delete order"
        onConfirm={handleDeleteOrder}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  )
}

export default AdminOrdersPage
