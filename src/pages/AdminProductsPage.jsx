import { useCallback, useEffect, useMemo, useState } from 'react'
import AdminLayout from '../components/AdminLayout'
import AdminModal, { ConfirmDialog } from '../components/AdminModal'
import { DEFAULT_STORE_SETTINGS, PRODUCT_CATEGORIES } from '../data/adminSeed'
import {
  createProduct,
  deleteProduct,
  exportToCsv,
  fetchProducts,
  fetchStoreSettings,
  formatCurrency,
  subscribeToTable,
  updateProduct
} from '../data/adminStore'

function emptyProductForm(defaultThreshold = 5) {
  return {
    name: '',
    sku: '',
    category: PRODUCT_CATEGORIES[0],
    price: '',
    stock: '10',
    lowStockThreshold: String(defaultThreshold),
    imageUrl: '',
    description: ''
  }
}

function stockPillClass(status) {
  if (status === 'In stock') return 'admin-pill--success'
  if (status === 'Low stock') return 'admin-pill--warn'
  return 'admin-pill--danger'
}

function AdminProductsPage() {
  const [settings, setSettings] = useState(DEFAULT_STORE_SETTINGS)
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [stockFilter, setStockFilter] = useState('All')
  const [sortBy, setSortBy] = useState('newest')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [form, setForm] = useState(() => emptyProductForm(DEFAULT_STORE_SETTINGS.defaultLowStockThreshold))
  const [formError, setFormError] = useState('')

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [notice, setNotice] = useState('')

  const loadData = useCallback(async () => {
    try {
      const [prodData, setData] = await Promise.all([fetchProducts(), fetchStoreSettings()])
      setProducts(prodData)
      setSettings(setData)
      setError('')
    } catch (err) {
      setError(err.message || 'Failed to load products from database.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData()
    }, 0)
    const unsub = subscribeToTable('products', loadData)
    return () => {
      clearTimeout(timer)
      unsub()
    }
  }, [loadData])

  const stats = useMemo(() => {
    const inStock = products.filter((p) => p.stockStatus === 'In stock').length
    const lowStock = products.filter((p) => p.stockStatus === 'Low stock').length
    const outOfStock = products.filter((p) => p.stockStatus === 'Out of stock').length
    const totalUnits = products.reduce((sum, p) => sum + Number(p.stock || 0), 0)
    const totalValue = products.reduce(
      (sum, p) => sum + Number(p.price || 0) * Number(p.stock || 0),
      0
    )
    return { inStock, lowStock, outOfStock, totalUnits, totalValue }
  }, [products])

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase()
    const list = products.filter((product) => {
      const matchesQuery =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.sku.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query)
      const matchesCategory = categoryFilter === 'All' || product.category === categoryFilter
      const matchesStock = stockFilter === 'All' || product.stockStatus === stockFilter
      return matchesQuery && matchesCategory && matchesStock
    })

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'name-asc':
          return a.name.localeCompare(b.name)
        case 'price-asc':
          return a.price - b.price
        case 'price-desc':
          return b.price - a.price
        case 'stock-asc':
          return a.stock - b.stock
        default:
          return Number(b.id) - Number(a.id)
      }
    })
  }, [products, search, categoryFilter, stockFilter, sortBy])

  const openCreateModal = () => {
    setEditingProduct(null)
    setForm(emptyProductForm(settings.defaultLowStockThreshold))
    setFormError('')
    setModalOpen(true)
  }

  const openEditModal = (product) => {
    setEditingProduct(product)
    setForm({
      name: product.name,
      sku: product.sku,
      category: product.category,
      price: String(product.price),
      stock: String(product.stock),
      lowStockThreshold: String(product.lowStockThreshold ?? settings.defaultLowStockThreshold),
      imageUrl: product.imageUrl || '',
      description: product.description || ''
    })
    setFormError('')
    setModalOpen(true)
  }

  const handleFieldChange = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }))
    setFormError('')
  }

  const handleSaveProduct = async (event) => {
    event.preventDefault()

    const name = form.name.trim()
    const sku = form.sku.trim().toUpperCase()
    const price = Number(form.price)
    const stock = Math.max(0, Math.round(Number(form.stock) || 0))
    const lowStockThreshold = Math.max(0, Math.round(Number(form.lowStockThreshold) || 0))

    if (!name || !sku) {
      setFormError('Product name and SKU are required.')
      return
    }
    if (Number.isNaN(price) || price < 0) {
      setFormError('Please enter a valid non-negative price.')
      return
    }

    const payload = {
      name,
      sku,
      category: form.category,
      price,
      stock,
      lowStockThreshold,
      imageUrl:
        form.imageUrl.trim() ||
        `https://placehold.co/120x120/png?text=${encodeURIComponent(name.slice(0, 8))}`,
      description: form.description.trim()
    }

    setSaving(true)
    setFormError('')
    try {
      if (editingProduct) {
        const updated = await updateProduct(editingProduct.id, payload)
        setProducts((current) => current.map((p) => (p.id === updated.id ? updated : p)))
        setNotice(`Updated "${updated.name}" in the database.`)
      } else {
        const created = await createProduct(payload)
        setProducts((current) => [created, ...current])
        setNotice(`Added "${created.name}" to the live catalog.`)
      }
      setModalOpen(false)
      setEditingProduct(null)
    } catch (err) {
      setFormError(err.message || 'Unable to save product.')
    } finally {
      setSaving(false)
    }
  }

  const handleAdjustStock = async (product, delta) => {
    const nextStock = Math.max(0, Number(product.stock || 0) + delta)
    setError('')
    try {
      const updated = await updateProduct(product.id, { stock: nextStock })
      setProducts((current) => current.map((p) => (p.id === updated.id ? updated : p)))
    } catch (err) {
      setError(err.message || 'Failed to update stock quantity.')
    }
  }

  const handleDuplicate = async (product) => {
    setError('')
    try {
      const created = await createProduct({
        name: `${product.name} (Copy)`,
        sku: `${product.sku}-${String(Date.now()).slice(-4)}`,
        category: product.category,
        price: product.price,
        stock: product.stock,
        lowStockThreshold: product.lowStockThreshold,
        imageUrl: product.imageUrl,
        description: product.description
      })
      setProducts((current) => [created, ...current])
      setNotice(`Duplicated "${product.name}".`)
    } catch (err) {
      setError(err.message || 'Failed to duplicate product.')
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setSaving(true)
    setError('')
    try {
      await deleteProduct(deleteTarget.id)
      setProducts((current) => current.filter((p) => p.id !== deleteTarget.id))
      setNotice(`Deleted "${deleteTarget.name}" from the database.`)
      setDeleteTarget(null)
    } catch (err) {
      setError(err.message || 'Failed to delete product.')
    } finally {
      setSaving(false)
    }
  }

  const handleExport = () => {
    exportToCsv(
      `eltronics-products-${new Date().toISOString().slice(0, 10)}.csv`,
      ['ID', 'Name', 'SKU', 'Category', 'Price', 'Stock', 'Low Threshold', 'Status', 'Description'],
      filteredProducts.map((p) => [
        p.id,
        p.name,
        p.sku,
        p.category,
        p.price,
        p.stock,
        p.lowStockThreshold,
        p.stockStatus,
        p.description
      ])
    )
    setNotice(`Exported ${filteredProducts.length} product(s) to CSV.`)
  }

  const clearFilters = () => {
    setSearch('')
    setCategoryFilter('All')
    setStockFilter('All')
    setSortBy('newest')
  }

  return (
    <AdminLayout
      eyebrow="Catalog & Stock"
      title="Products & Inventory"
      subtitle="Online database catalog — updates sync live to every browser and device."
      lowStockCount={settings.lowStockAlerts !== false ? stats.lowStock + stats.outOfStock : 0}
      actions={
        <>
          <button type="button" className="ghost" onClick={handleExport} disabled={loading}>
            Export CSV
          </button>
          <button type="button" className="primary" onClick={openCreateModal} disabled={loading}>
            + Add Product
          </button>
        </>
      }
    >
      <section className="admin-stats">
        <article className="admin-stat-card">
          <div className="admin-stat-label">Total SKUs</div>
          <strong className="admin-stat-value">{products.length}</strong>
          <span className="admin-stat-meta">{stats.totalUnits} total units in stock</span>
        </article>
        <article className="admin-stat-card">
          <div className="admin-stat-label">In Stock</div>
          <strong className="admin-stat-value">{stats.inStock}</strong>
          <span className="admin-stat-meta">Healthy inventory levels</span>
        </article>
        <article className="admin-stat-card">
          <div className="admin-stat-label">Low / Out of Stock</div>
          <strong className="admin-stat-value">{stats.lowStock + stats.outOfStock}</strong>
          <span className="admin-stat-meta">
            {stats.lowStock} low · {stats.outOfStock} out of stock
          </span>
        </article>
        <article className="admin-stat-card">
          <div className="admin-stat-label">Inventory Value</div>
          <strong className="admin-stat-value">
            {formatCurrency(stats.totalValue, settings.currency)}
          </strong>
          <span className="admin-stat-meta">Retail stock valuation</span>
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
            placeholder="Search by product name, SKU, or description..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <select
            className="admin-filter-select"
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            aria-label="Filter by category"
          >
            <option value="All">All categories</option>
            {PRODUCT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <select
            className="admin-filter-select"
            value={stockFilter}
            onChange={(event) => setStockFilter(event.target.value)}
            aria-label="Filter by stock status"
          >
            <option value="All">All stock statuses</option>
            <option value="In stock">In stock</option>
            <option value="Low stock">Low stock</option>
            <option value="Out of stock">Out of stock</option>
          </select>
          <select
            className="admin-filter-select"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            aria-label="Sort products"
          >
            <option value="newest">Sort: Newest</option>
            <option value="name-asc">Sort: Name A–Z</option>
            <option value="price-asc">Sort: Price low–high</option>
            <option value="price-desc">Sort: Price high–low</option>
            <option value="stock-asc">Sort: Stock low–high</option>
          </select>
        </div>

        {loading ? (
          <div className="admin-loading-state">
            <div className="admin-spinner" aria-hidden="true" />
            <p>Loading products from database...</p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Inventory</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="admin-table-empty">
                      No products match your filters.{' '}
                      <button type="button" className="admin-text-link" onClick={clearFilters}>
                        Clear filters
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((product) => (
                    <tr key={product.id}>
                      <td>
                        <div className="admin-product-cell">
                          <img
                            src={product.imageUrl || 'https://placehold.co/48x48/png?text=Item'}
                            alt={product.name}
                            className="admin-product-thumb"
                          />
                          <div>
                            <strong>{product.name}</strong>
                            <div className="admin-subtext admin-mono">{product.sku}</div>
                          </div>
                        </div>
                      </td>
                      <td>{product.category}</td>
                      <td className="admin-mono">
                        {formatCurrency(product.price, settings.currency)}
                      </td>
                      <td>
                        <div className="admin-qty-stepper">
                          <button
                            type="button"
                            onClick={() => handleAdjustStock(product, -1)}
                            aria-label={`Decrease stock for ${product.name}`}
                            disabled={product.stock <= 0}
                          >
                            −
                          </button>
                          <span className="admin-mono">{product.stock}</span>
                          <button
                            type="button"
                            onClick={() => handleAdjustStock(product, 1)}
                            aria-label={`Increase stock for ${product.name}`}
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td>
                        <span className={`admin-pill ${stockPillClass(product.stockStatus)}`}>
                          {product.stockStatus}
                        </span>
                      </td>
                      <td>
                        <div className="admin-actions">
                          <button
                            type="button"
                            className="ghost small"
                            onClick={() => openEditModal(product)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="ghost small"
                            onClick={() => handleDuplicate(product)}
                          >
                            Duplicate
                          </button>
                          <button
                            type="button"
                            className="ghost small admin-action-danger"
                            onClick={() => setDeleteTarget(product)}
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
        )}
      </section>

      <AdminModal
        open={modalOpen}
        title={editingProduct ? 'Edit Product' : 'Add New Product'}
        subtitle={
          editingProduct
            ? `Update details and inventory for ${editingProduct.sku}.`
            : 'Add a new item to the Eltronics store catalog.'
        }
        onClose={() => !saving && setModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="ghost"
              disabled={saving}
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" form="product-form" className="primary" disabled={saving}>
              {saving ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Product'}
            </button>
          </>
        }
      >
        <form id="product-form" className="admin-form" onSubmit={handleSaveProduct}>
          {formError && <div className="admin-error">{formError}</div>}
          <div className="admin-form-grid">
            <label>
              Product name *
              <input
                required
                placeholder="e.g. Raspberry Pi 5"
                value={form.name}
                onChange={handleFieldChange('name')}
              />
            </label>
            <label>
              SKU *
              <input
                required
                placeholder="e.g. CC-RPI-005"
                value={form.sku}
                onChange={handleFieldChange('sku')}
              />
            </label>
            <label>
              Category
              <select value={form.category} onChange={handleFieldChange('category')}>
                {PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Price ({settings.currency}) *
              <input
                required
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={form.price}
                onChange={handleFieldChange('price')}
              />
            </label>
            <label>
              Stock quantity *
              <input
                required
                type="number"
                min="0"
                step="1"
                value={form.stock}
                onChange={handleFieldChange('stock')}
              />
            </label>
            <label>
              Low-stock alert threshold
              <input
                type="number"
                min="0"
                step="1"
                value={form.lowStockThreshold}
                onChange={handleFieldChange('lowStockThreshold')}
              />
            </label>
          </div>
          <label>
            Image URL
            <input
              placeholder="https://example.com/product.png"
              value={form.imageUrl}
              onChange={handleFieldChange('imageUrl')}
            />
          </label>
          {form.imageUrl.trim() && (
            <div className="admin-image-preview">
              <img src={form.imageUrl.trim()} alt="Preview" />
              <span>Image preview</span>
            </div>
          )}
          <label>
            Description
            <textarea
              rows="3"
              placeholder="Short technical description shown in the store..."
              value={form.description}
              onChange={handleFieldChange('description')}
            />
          </label>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete product"
        message={`Are you sure you want to permanently remove "${deleteTarget?.name}" (${deleteTarget?.sku}) from your inventory?`}
        confirmLabel={saving ? 'Deleting...' : 'Delete product'}
        onConfirm={confirmDelete}
        onCancel={() => !saving && setDeleteTarget(null)}
      />
    </AdminLayout>
  )
}

export default AdminProductsPage
