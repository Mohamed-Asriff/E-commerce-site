import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminLayout from '../components/AdminLayout'
import { DEFAULT_STORE_SETTINGS, ORDER_STATUSES } from '../data/adminSeed'
import {
  fetchCustomers,
  fetchOrders,
  fetchProducts,
  fetchStoreSettings,
  formatCurrency,
  subscribeToTable
} from '../data/adminStore'

function getStatusClass(status) {
  switch (status) {
    case 'Delivered':
    case 'In stock':
    case 'Active':
    case 'Paid':
      return 'admin-pill--success'
    case 'Shipped':
    case 'Processing':
    case 'VIP':
      return 'admin-pill--info'
    case 'Pending':
    case 'Low stock':
      return 'admin-pill--warn'
    case 'Cancelled':
    case 'Out of stock':
    case 'Blocked':
    case 'Refunded':
      return 'admin-pill--danger'
    default:
      return 'admin-pill--neutral'
  }
}

function AdminDashboardPage() {
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [customers, setCustomers] = useState([])
  const [settings, setSettings] = useState(DEFAULT_STORE_SETTINGS)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadData = useCallback(async () => {
    try {
      const [prodData, ordData, custData, setData] = await Promise.all([
        fetchProducts(),
        fetchOrders(),
        fetchCustomers(),
        fetchStoreSettings()
      ])
      setProducts(prodData)
      setOrders(ordData)
      setCustomers(custData)
      setSettings(setData)
      setError('')
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data from database.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData()
    }, 0)
    const unsubs = [
      subscribeToTable('products', loadData),
      subscribeToTable('orders', loadData),
      subscribeToTable('customers', loadData),
      subscribeToTable('store_settings', loadData)
    ]
    return () => {
      clearTimeout(timer)
      unsubs.forEach((unsub) => unsub())
    }
  }, [loadData])

  const activeOrders = orders.filter((order) => order.status !== 'Cancelled')
  const totalRevenue = activeOrders.reduce((sum, order) => sum + Number(order.total || 0), 0)
  const pendingOrders = orders.filter(
    (order) => order.status === 'Pending' || order.status === 'Processing'
  )
  const lowStockItems = products.filter(
    (product) => product.stockStatus === 'Low stock' || product.stockStatus === 'Out of stock'
  )
  const outOfStockCount = products.filter((product) => product.stockStatus === 'Out of stock').length
  const totalInventoryValue = products.reduce(
    (sum, product) => sum + Number(product.price || 0) * Number(product.stock || 0),
    0
  )
  const activeCustomers = customers.filter((customer) => customer.status === 'Active').length
  const vipCustomers = customers.filter((customer) => customer.segment === 'VIP').length

  const categoryBreakdown = Object.entries(
    products.reduce((acc, product) => {
      acc[product.category] = (acc[product.category] || 0) + 1
      return acc
    }, {})
  ).sort((a, b) => b[1] - a[1])

  const maxCategoryCount = Math.max(1, ...categoryBreakdown.map(([, count]) => count))

  const orderStatusBreakdown = ORDER_STATUSES.map((status) => ({
    status,
    count: orders.filter((order) => order.status === status).length
  }))

  const recentOrders = [...orders]
    .sort((a, b) => String(b.date).localeCompare(String(a.date)) || Number(b.id) - Number(a.id))
    .slice(0, 5)

  return (
    <AdminLayout
      eyebrow="Overview"
      title="Dashboard"
      subtitle={`Live store snapshot for ${settings.storeName} — synced across all devices.`}
      lowStockCount={settings.lowStockAlerts !== false ? lowStockItems.length : 0}
      pendingOrdersCount={settings.orderAlerts !== false ? pendingOrders.length : 0}
      actions={
        <>
          <Link to="/admin/products" className="ghost ghost-link">
            Manage Products
          </Link>
          <Link to="/admin/orders" className="primary ghost-link">
            View Orders
          </Link>
        </>
      }
    >
      {error && (
        <div className="admin-error">
          <span>{error}</span>
          <button type="button" className="admin-text-link" onClick={loadData}>
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="admin-card admin-loading-state">
          <div className="admin-spinner" aria-hidden="true" />
          <p>Loading live store data...</p>
        </div>
      ) : (
        <>
          <section className="admin-stats">
            <article className="admin-stat-card">
              <div className="admin-stat-label">Total Revenue</div>
              <strong className="admin-stat-value">
                {formatCurrency(totalRevenue, settings.currency)}
              </strong>
              <span className="admin-stat-meta">Across {activeOrders.length} active orders</span>
            </article>

            <article className="admin-stat-card">
              <div className="admin-stat-label">Orders</div>
              <strong className="admin-stat-value">{orders.length}</strong>
              <span className="admin-stat-meta">
                {pendingOrders.length} pending or processing
              </span>
            </article>

            <article className="admin-stat-card">
              <div className="admin-stat-label">Products &amp; Inventory</div>
              <strong className="admin-stat-value">{products.length}</strong>
              <span className="admin-stat-meta">
                {lowStockItems.length} alerts ({outOfStockCount} out of stock)
              </span>
            </article>

            <article className="admin-stat-card">
              <div className="admin-stat-label">Customers</div>
              <strong className="admin-stat-value">{customers.length}</strong>
              <span className="admin-stat-meta">
                {activeCustomers} active · {vipCustomers} VIP
              </span>
            </article>
          </section>

          <section className="admin-grid">
            <div className="admin-card">
              <div className="admin-card-head">
                <div>
                  <h2>Inventory by Category</h2>
                  <p>
                    Total stock value:{' '}
                    <strong>{formatCurrency(totalInventoryValue, settings.currency)}</strong>
                  </p>
                </div>
                <Link to="/admin/products" className="admin-text-link">
                  Full catalog →
                </Link>
              </div>

              {categoryBreakdown.length === 0 ? (
                <div className="admin-empty-inline">No products yet.</div>
              ) : (
                <div className="analytics-bars">
                  {categoryBreakdown.map(([category, count]) => (
                    <div key={category} className="analytics-row">
                      <span>{category}</span>
                      <div className="analytics-track">
                        <div
                          className="analytics-fill"
                          style={{ width: `${Math.round((count / maxCategoryCount) * 100)}%` }}
                        />
                      </div>
                      <strong>{count}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="admin-card">
              <div className="admin-card-head">
                <div>
                  <h2>Order Status Breakdown</h2>
                  <p>Live distribution of all customer orders.</p>
                </div>
                <Link to="/admin/orders" className="admin-text-link">
                  Manage orders →
                </Link>
              </div>

              <div className="analytics-bars">
                {orderStatusBreakdown.map(({ status, count }) => (
                  <div key={status} className="analytics-row">
                    <span>
                      <span className={`admin-pill ${getStatusClass(status)}`}>{status}</span>
                    </span>
                    <div className="analytics-track">
                      <div
                        className="analytics-fill"
                        style={{
                          width: `${orders.length ? Math.round((count / orders.length) * 100) : 0}%`
                        }}
                      />
                    </div>
                    <strong>{count}</strong>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="admin-grid">
            <div className="admin-card">
              <div className="admin-card-head">
                <div>
                  <h2>Recent Orders</h2>
                  <p>Latest incoming customer purchases.</p>
                </div>
                <Link to="/admin/orders" className="admin-text-link">
                  All orders →
                </Link>
              </div>

              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Customer</th>
                      <th>Total</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.length === 0 ? (
                      <tr>
                        <td colSpan="4" className="admin-table-empty">
                          No orders recorded yet.
                        </td>
                      </tr>
                    ) : (
                      recentOrders.map((order) => (
                        <tr key={order.id}>
                          <td className="admin-mono">#{order.id}</td>
                          <td>{order.customer}</td>
                          <td className="admin-mono">
                            {formatCurrency(order.total, settings.currency)}
                          </td>
                          <td>
                            <span className={`admin-pill ${getStatusClass(order.status)}`}>
                              {order.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="admin-card">
              <div className="admin-card-head">
                <div>
                  <h2>Low Stock Alerts</h2>
                  <p>Items at or below their reorder threshold.</p>
                </div>
                <Link to="/admin/products" className="admin-text-link">
                  Restock →
                </Link>
              </div>

              {lowStockItems.length === 0 ? (
                <div className="admin-empty-inline">All products are well stocked.</div>
              ) : (
                <div className="admin-alert-list">
                  {lowStockItems.map((product) => (
                    <div key={product.id} className="admin-alert-item">
                      <div>
                        <strong>{product.name}</strong>
                        <div className="admin-subtext">
                          <span className="admin-mono">{product.sku}</span> · {product.category}
                        </div>
                      </div>
                      <div className="admin-alert-right">
                        <span className="admin-mono">{product.stock} left</span>
                        <span className={`admin-pill ${getStatusClass(product.stockStatus)}`}>
                          {product.stockStatus}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="admin-card">
            <div className="admin-card-head">
              <div>
                <h2>Quick Actions</h2>
                <p>Jump straight into common store operations.</p>
              </div>
            </div>
            <div className="admin-quick-actions">
              <Link to="/admin/products" className="admin-quick-tile">
                <strong>Products &amp; Inventory</strong>
                <span>Add, edit, restock, duplicate, or export SKUs.</span>
              </Link>
              <Link to="/admin/orders" className="admin-quick-tile">
                <strong>Order Management</strong>
                <span>Create orders, update fulfillment &amp; print invoices.</span>
              </Link>
              <Link to="/admin/customers" className="admin-quick-tile">
                <strong>Customer Directory</strong>
                <span>View spend history, segments, notes &amp; status.</span>
              </Link>
              <Link to="/admin/settings" className="admin-quick-tile">
                <strong>Store Settings</strong>
                <span>Thresholds, backups, contact info &amp; preferences.</span>
              </Link>
            </div>
          </section>
        </>
      )}
    </AdminLayout>
  )
}

export default AdminDashboardPage
