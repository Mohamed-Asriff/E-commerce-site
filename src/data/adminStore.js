import {
  initialCustomers,
  initialOrders,
  initialProducts,
  initialSettings
} from './adminSeed'

export const PRODUCTS_STORAGE_KEY = 'eltronic-admin-products'
export const ORDERS_STORAGE_KEY = 'eltronics-admin-orders'
export const CUSTOMERS_STORAGE_KEY = 'eltronics-admin-customers'
export const SETTINGS_STORAGE_KEY = 'eltronics-admin-settings'

export function computeStockStatus(stock, threshold = 5) {
  const qty = Math.max(0, Number(stock) || 0)
  const limit = Math.max(0, Number(threshold) || 0)
  if (qty <= 0) return 'Out of stock'
  if (qty <= limit) return 'Low stock'
  return 'In stock'
}

export function normalizeProduct(product) {
  if (!product || typeof product !== 'object') {
    return product
  }

  const lowStockThreshold =
    product.lowStockThreshold !== undefined ? Math.max(0, Number(product.lowStockThreshold) || 0) : 5

  let stock
  if (product.stock !== undefined && product.stock !== null && product.stock !== '') {
    stock = Math.max(0, Math.round(Number(product.stock) || 0))
  } else if (product.stockStatus === 'In stock') {
    stock = 12
  } else if (product.stockStatus === 'Low stock') {
    stock = Math.min(3, lowStockThreshold)
  } else {
    stock = 0
  }

  return {
    id: product.id,
    name: product.name ?? '',
    sku: product.sku ?? '',
    category: product.category ?? 'Arduino Boards',
    price: Number(product.price) || 0,
    stock,
    lowStockThreshold,
    stockStatus: computeStockStatus(stock, lowStockThreshold),
    imageUrl: product.imageUrl ?? '',
    description: product.description ?? ''
  }
}

export function normalizeOrder(order) {
  if (!order || typeof order !== 'object') {
    return order
  }

  return {
    id: order.id,
    customer: order.customer ?? '',
    email: order.email ?? '',
    itemName: order.itemName ?? '',
    quantity: Math.max(1, Number(order.quantity) || 1),
    total: Math.max(0, Number(order.total) || 0),
    contactNumber: order.contactNumber ?? '',
    shippingAddress: order.shippingAddress ?? '',
    status: order.status ?? 'Pending',
    paymentStatus: order.paymentStatus ?? 'Pending',
    date: order.date ?? new Date().toISOString().slice(0, 10),
    notes: order.notes ?? ''
  }
}

export function normalizeCustomer(customer) {
  if (!customer || typeof customer !== 'object') {
    return customer
  }

  return {
    id: customer.id,
    fullName: customer.fullName ?? '',
    email: customer.email ?? '',
    phone: customer.phone ?? '',
    address: customer.address ?? '',
    city: customer.city ?? '',
    segment: customer.segment ?? 'New',
    status: customer.status ?? 'Active',
    joinedAt: customer.joinedAt ?? new Date().toISOString().slice(0, 10),
    notes: customer.notes ?? ''
  }
}

function readStorage(key, fallback, normalizer) {
  if (typeof window === 'undefined') {
    return normalizer ? fallback.map(normalizer) : fallback
  }

  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) {
      return normalizer ? fallback.map(normalizer) : fallback
    }
    const parsed = JSON.parse(raw)
    if (Array.isArray(fallback)) {
      if (!Array.isArray(parsed)) {
        return normalizer ? fallback.map(normalizer) : fallback
      }
      return normalizer ? parsed.map(normalizer) : parsed
    }
    return parsed && typeof parsed === 'object' ? { ...fallback, ...parsed } : fallback
  } catch {
    return normalizer ? fallback.map(normalizer) : fallback
  }
}

function writeStorage(key, value) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadAdminProducts(seed = initialProducts) {
  return readStorage(PRODUCTS_STORAGE_KEY, seed, normalizeProduct)
}

export function saveAdminProducts(products) {
  writeStorage(PRODUCTS_STORAGE_KEY, products.map(normalizeProduct))
}

export function loadAdminOrders(seed = initialOrders) {
  return readStorage(ORDERS_STORAGE_KEY, seed, normalizeOrder)
}

export function saveAdminOrders(orders) {
  writeStorage(ORDERS_STORAGE_KEY, orders.map(normalizeOrder))
}

export function loadAdminCustomers(seed = initialCustomers) {
  return readStorage(CUSTOMERS_STORAGE_KEY, seed, normalizeCustomer)
}

export function saveAdminCustomers(customers) {
  writeStorage(CUSTOMERS_STORAGE_KEY, customers.map(normalizeCustomer))
}

export function loadAdminSettings(seed = initialSettings) {
  return readStorage(SETTINGS_STORAGE_KEY, seed)
}

export function saveAdminSettings(settings) {
  writeStorage(SETTINGS_STORAGE_KEY, { ...initialSettings, ...settings })
}

export function resetAllAdminData() {
  saveAdminProducts(initialProducts)
  saveAdminOrders(initialOrders)
  saveAdminCustomers(initialCustomers)
  saveAdminSettings(initialSettings)
}

export function formatCurrency(amount, currency = 'LKR') {
  const value = Number(amount) || 0
  return `${currency} ${value.toLocaleString('en-US', {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2
  })}`
}

export function exportToCsv(filename, headers, rows) {
  const escapeCell = (value) => {
    const str = String(value ?? '')
    return `"${str.replace(/"/g, '""')}"`
  }

  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(','))
  ]

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function exportJsonBackup() {
  const payload = {
    exportedAt: new Date().toISOString(),
    products: loadAdminProducts(),
    orders: loadAdminOrders(),
    customers: loadAdminCustomers(),
    settings: loadAdminSettings()
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', `eltronics-backup-${new Date().toISOString().slice(0, 10)}.json`)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
