import {
  DEFAULT_STORE_SETTINGS,
  seedCustomers,
  seedOrders,
  seedProducts
} from './adminSeed'
import { requireSupabase, supabase } from '../lib/supabaseClient'

export function computeStockStatus(stock, threshold = 5) {
  const qty = Math.max(0, Number(stock) || 0)
  const limit = Math.max(0, Number(threshold) || 0)
  if (qty <= 0) return 'Out of stock'
  if (qty <= limit) return 'Low stock'
  return 'In stock'
}

function handleDbError(error, fallbackMessage) {
  if (!error) return new Error(fallbackMessage)
  if (error.code === '23505') {
    if (String(error.message).toLowerCase().includes('sku')) {
      return new Error('A product with that SKU already exists.')
    }
    if (String(error.message).toLowerCase().includes('email')) {
      return new Error('A customer with that email already exists.')
    }
    return new Error('A record with the same unique value already exists.')
  }
  if (error.code === '42501') {
    const detail = error.message ? ` (${error.message})` : ''
    return new Error(
      `Permission denied${detail}. Check Supabase table GRANTs / RLS policies by re-running supabase/schema.sql, or sign in with an authorized admin account.`
    )
  }
  return new Error(error.message || fallbackMessage)
}

function mapProductFromDb(row) {
  const stock = Math.max(0, Math.round(Number(row.stock) || 0))
  const lowStockThreshold = Math.max(0, Math.round(Number(row.low_stock_threshold ?? 5)))
  return {
    id: row.id,
    name: row.name ?? '',
    sku: row.sku ?? '',
    category: row.category ?? 'Arduino Boards',
    price: Number(row.price) || 0,
    stock,
    lowStockThreshold,
    stockStatus: computeStockStatus(stock, lowStockThreshold),
    imageUrl: row.image_url ?? '',
    description: row.description ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}

function generateInternalCode() {
  const stamp = Date.now().toString(36).toUpperCase()
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `EL-${stamp}-${rand}`
}

function mapProductToDb(product) {
  const rawSku = String(product.sku ?? '').trim().toUpperCase()
  return {
    name: String(product.name ?? '').trim(),
    sku: rawSku || generateInternalCode(),
    category: product.category ?? 'Arduino Boards',
    price: Math.max(0, Number(product.price) || 0),
    stock: Math.max(0, Math.round(Number(product.stock) || 0)),
    low_stock_threshold: Math.max(0, Math.round(Number(product.lowStockThreshold ?? 5))),
    image_url: String(product.imageUrl ?? '').trim(),
    description: String(product.description ?? '').trim()
  }
}

function mapCustomerFromDb(row) {
  return {
    id: row.id,
    fullName: row.full_name ?? '',
    email: row.email ?? '',
    phone: row.phone ?? '',
    address: row.address ?? '',
    city: row.city ?? '',
    segment: row.segment ?? 'New',
    status: row.status ?? 'Active',
    joinedAt: row.joined_at ?? new Date().toISOString().slice(0, 10),
    notes: row.notes ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}

function mapCustomerToDb(customer) {
  return {
    full_name: String(customer.fullName ?? '').trim(),
    email: String(customer.email ?? '').trim().toLowerCase(),
    phone: String(customer.phone ?? '').trim(),
    address: String(customer.address ?? '').trim(),
    city: String(customer.city ?? '').trim(),
    segment: customer.segment ?? 'New',
    status: customer.status ?? 'Active',
    notes: String(customer.notes ?? '').trim(),
    ...(customer.joinedAt ? { joined_at: customer.joinedAt } : {})
  }
}

function mapOrderFromDb(row) {
  return {
    id: row.id,
    customer: row.customer_name ?? '',
    email: row.email ?? '',
    itemName: row.item_name ?? '',
    quantity: Math.max(1, Number(row.quantity) || 1),
    total: Math.max(0, Number(row.total) || 0),
    contactNumber: row.contact_number ?? '',
    shippingAddress: row.shipping_address ?? '',
    status: row.status ?? 'Pending',
    paymentStatus: row.payment_status ?? 'Pending',
    date: row.order_date ?? new Date().toISOString().slice(0, 10),
    notes: row.notes ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}

function mapOrderToDb(order) {
  const payload = {}
  if (order.customer !== undefined) payload.customer_name = String(order.customer).trim()
  if (order.email !== undefined) payload.email = String(order.email).trim()
  if (order.itemName !== undefined) payload.item_name = String(order.itemName).trim()
  if (order.quantity !== undefined) payload.quantity = Math.max(1, Math.round(Number(order.quantity) || 1))
  if (order.total !== undefined) payload.total = Math.max(0, Number(order.total) || 0)
  if (order.contactNumber !== undefined) payload.contact_number = String(order.contactNumber).trim()
  if (order.shippingAddress !== undefined) payload.shipping_address = String(order.shippingAddress).trim()
  if (order.status !== undefined) payload.status = order.status
  if (order.paymentStatus !== undefined) payload.payment_status = order.paymentStatus
  if (order.date !== undefined) payload.order_date = order.date
  if (order.notes !== undefined) payload.notes = String(order.notes).trim()
  return payload
}

function mapSettingsFromDb(row) {
  if (!row) return { ...DEFAULT_STORE_SETTINGS }
  return {
    storeName: row.store_name ?? DEFAULT_STORE_SETTINGS.storeName,
    supportEmail: row.support_email ?? DEFAULT_STORE_SETTINGS.supportEmail,
    contactPhone: row.contact_phone ?? DEFAULT_STORE_SETTINGS.contactPhone,
    currency: row.currency ?? DEFAULT_STORE_SETTINGS.currency,
    defaultLowStockThreshold:
      row.default_low_stock_threshold !== undefined
        ? Math.max(0, Number(row.default_low_stock_threshold) || 0)
        : DEFAULT_STORE_SETTINGS.defaultLowStockThreshold,
    lowStockAlerts: row.low_stock_alerts !== false,
    orderAlerts: row.order_alerts !== false
  }
}

// =========================================================
// Products CRUD
// =========================================================
export async function fetchProducts() {
  const client = requireSupabase()
  const { data, error } = await client
    .from('products')
    .select('*')
    .order('id', { ascending: false })
  if (error) throw handleDbError(error, 'Failed to load products.')
  return (data || []).map(mapProductFromDb)
}

export async function createProduct(product) {
  const client = requireSupabase()
  const { data, error } = await client
    .from('products')
    .insert(mapProductToDb(product))
    .select()
    .single()
  if (error) throw handleDbError(error, 'Failed to create product.')
  return mapProductFromDb(data)
}

export async function updateProduct(id, patch) {
  const client = requireSupabase()
  const payload = {}
  if (patch.name !== undefined) payload.name = String(patch.name).trim()
  if (patch.sku !== undefined) payload.sku = String(patch.sku).trim().toUpperCase()
  if (patch.category !== undefined) payload.category = patch.category
  if (patch.price !== undefined) payload.price = Math.max(0, Number(patch.price) || 0)
  if (patch.stock !== undefined) payload.stock = Math.max(0, Math.round(Number(patch.stock) || 0))
  if (patch.lowStockThreshold !== undefined) {
    payload.low_stock_threshold = Math.max(0, Math.round(Number(patch.lowStockThreshold) || 0))
  }
  if (patch.imageUrl !== undefined) payload.image_url = String(patch.imageUrl).trim()
  if (patch.description !== undefined) payload.description = String(patch.description).trim()

  const { data, error } = await client
    .from('products')
    .update(payload)
    .eq('id', id)
    .select()
    .single()
  if (error) throw handleDbError(error, 'Failed to update product.')
  return mapProductFromDb(data)
}

export async function deleteProduct(id) {
  const client = requireSupabase()
  const { error } = await client.from('products').delete().eq('id', id)
  if (error) throw handleDbError(error, 'Failed to delete product.')
}

// =========================================================
// Customers CRUD
// =========================================================
export async function fetchCustomers() {
  const client = requireSupabase()
  const { data, error } = await client
    .from('customers')
    .select('*')
    .order('id', { ascending: false })
  if (error) throw handleDbError(error, 'Failed to load customers.')
  return (data || []).map(mapCustomerFromDb)
}

export async function createCustomer(customer) {
  const client = requireSupabase()
  const { data, error } = await client
    .from('customers')
    .insert(mapCustomerToDb(customer))
    .select()
    .single()
  if (error) throw handleDbError(error, 'Failed to create customer.')
  return mapCustomerFromDb(data)
}

export async function updateCustomer(id, patch) {
  const client = requireSupabase()
  const payload = {}
  if (patch.fullName !== undefined) payload.full_name = String(patch.fullName).trim()
  if (patch.email !== undefined) payload.email = String(patch.email).trim().toLowerCase()
  if (patch.phone !== undefined) payload.phone = String(patch.phone).trim()
  if (patch.address !== undefined) payload.address = String(patch.address).trim()
  if (patch.city !== undefined) payload.city = String(patch.city).trim()
  if (patch.segment !== undefined) payload.segment = patch.segment
  if (patch.status !== undefined) payload.status = patch.status
  if (patch.notes !== undefined) payload.notes = String(patch.notes).trim()

  const { data, error } = await client
    .from('customers')
    .update(payload)
    .eq('id', id)
    .select()
    .single()
  if (error) throw handleDbError(error, 'Failed to update customer.')
  return mapCustomerFromDb(data)
}

export async function deleteCustomer(id) {
  const client = requireSupabase()
  const { error } = await client.from('customers').delete().eq('id', id)
  if (error) throw handleDbError(error, 'Failed to delete customer.')
}

// =========================================================
// Orders CRUD
// =========================================================
export async function fetchOrders() {
  const client = requireSupabase()
  const { data, error } = await client
    .from('orders')
    .select('*')
    .order('order_date', { ascending: false })
    .order('id', { ascending: false })
  if (error) throw handleDbError(error, 'Failed to load orders.')
  return (data || []).map(mapOrderFromDb)
}

export async function createOrder(order) {
  const client = requireSupabase()
  const { data, error } = await client
    .from('orders')
    .insert(mapOrderToDb(order))
    .select()
    .single()
  if (error) throw handleDbError(error, 'Failed to create order.')
  return mapOrderFromDb(data)
}

export async function updateOrder(id, patch) {
  const client = requireSupabase()
  const { data, error } = await client
    .from('orders')
    .update(mapOrderToDb(patch))
    .eq('id', id)
    .select()
    .single()
  if (error) throw handleDbError(error, 'Failed to update order.')
  return mapOrderFromDb(data)
}

export async function deleteOrder(id) {
  const client = requireSupabase()
  const { error } = await client.from('orders').delete().eq('id', id)
  if (error) throw handleDbError(error, 'Failed to delete order.')
}

// =========================================================
// Store Settings
// =========================================================
export async function fetchStoreSettings() {
  if (!supabase) return { ...DEFAULT_STORE_SETTINGS }
  const { data, error } = await supabase
    .from('store_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle()
  if (error) throw handleDbError(error, 'Failed to load store settings.')
  return mapSettingsFromDb(data)
}

export async function saveStoreSettings(settings) {
  const client = requireSupabase()
  const payload = {
    id: 1,
    store_name: String(settings.storeName ?? DEFAULT_STORE_SETTINGS.storeName).trim(),
    support_email: String(settings.supportEmail ?? DEFAULT_STORE_SETTINGS.supportEmail).trim(),
    contact_phone: String(settings.contactPhone ?? DEFAULT_STORE_SETTINGS.contactPhone).trim(),
    currency: String(settings.currency ?? DEFAULT_STORE_SETTINGS.currency).trim() || 'LKR',
    default_low_stock_threshold: Math.max(
      0,
      Math.round(Number(settings.defaultLowStockThreshold) || 0)
    ),
    low_stock_alerts: Boolean(settings.lowStockAlerts),
    order_alerts: Boolean(settings.orderAlerts)
  }

  const { data, error } = await client
    .from('store_settings')
    .upsert(payload, { onConflict: 'id' })
    .select()
    .single()
  if (error) throw handleDbError(error, 'Failed to save store settings.')
  return mapSettingsFromDb(data)
}

// =========================================================
// Realtime Subscriptions
// =========================================================
export function subscribeToTable(table, onChange) {
  if (!supabase) return () => {}
  const channel = supabase
    .channel(`realtime-${table}-${Math.random().toString(36).slice(2, 8)}`)
    .on('postgres_changes', { event: '*', schema: 'public', table }, () => {
      onChange?.()
    })
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}

// =========================================================
// Backup & Reset Helpers
// =========================================================
export async function fetchAdminNavCounts() {
  if (!supabase) return { lowStock: 0, pending: 0 }
  try {
    const [settings, productsRes, ordersRes] = await Promise.all([
      fetchStoreSettings(),
      supabase.from('products').select('stock, low_stock_threshold'),
      supabase.from('orders').select('status').in('status', ['Pending', 'Processing'])
    ])

    const lowStock =
      settings.lowStockAlerts !== false
        ? (productsRes.data || []).filter(
            (p) => Number(p.stock) <= Number(p.low_stock_threshold ?? 5)
          ).length
        : 0
    const pending = settings.orderAlerts !== false ? (ordersRes.data || []).length : 0

    return { lowStock, pending }
  } catch {
    return { lowStock: 0, pending: 0 }
  }
}

export async function exportJsonBackup() {
  const [products, orders, customers, settings] = await Promise.all([
    fetchProducts(),
    fetchOrders(),
    fetchCustomers(),
    fetchStoreSettings()
  ])
  const payload = {
    exportedAt: new Date().toISOString(),
    products,
    orders,
    customers,
    settings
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

export async function resetAllAdminData() {
  const client = requireSupabase()

  // Clear existing rows first, then re-seed
  const [delOrders, delCustomers, delProducts] = await Promise.all([
    client.from('orders').delete().neq('id', 0),
    client.from('customers').delete().neq('id', 0),
    client.from('products').delete().neq('id', 0)
  ])
  if (delOrders.error) throw handleDbError(delOrders.error, 'Failed to reset orders.')
  if (delCustomers.error) throw handleDbError(delCustomers.error, 'Failed to reset customers.')
  if (delProducts.error) throw handleDbError(delProducts.error, 'Failed to reset products.')

  const [insProducts, insCustomers, insOrders] = await Promise.all([
    client.from('products').insert(seedProducts.map(mapProductToDb)),
    client.from('customers').insert(seedCustomers.map(mapCustomerToDb)),
    client.from('orders').insert(seedOrders.map(mapOrderToDb))
  ])
  if (insProducts.error) throw handleDbError(insProducts.error, 'Failed to seed products.')
  if (insCustomers.error) throw handleDbError(insCustomers.error, 'Failed to seed customers.')
  if (insOrders.error) throw handleDbError(insOrders.error, 'Failed to seed orders.')

  await saveStoreSettings(DEFAULT_STORE_SETTINGS)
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
