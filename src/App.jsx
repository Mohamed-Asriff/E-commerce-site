import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import './App.css'
import productBoard from './assets/product-board.svg'
import productSensor from './assets/product-sensor.svg'
import productLed from './assets/product-led.svg'
import productMotor from './assets/product-motor.svg'
import productDisplay from './assets/product-display.svg'
import productPower from './assets/product-power.svg'
import Header from './components/Header'
import Footer from './components/Footer'
import AdminModal from './components/AdminModal'
import { DEFAULT_STORE_SETTINGS } from './data/adminSeed'
import { isSupabaseConfigured } from './lib/supabaseClient'
import {
  fetchProducts,
  fetchStoreSettings,
  formatCurrency,
  subscribeToTable
} from './data/adminStore'

const HERO_SLIDES = [
  {
    eyebrow: 'DESIGN · WIRE · INNOVATE',
    title: 'Powering your next electronic build',
    body: 'Trusted microcontrollers, sensors, and workshop gear for hobbyists, students, and engineers across Sri Lanka.',
    cta: 'Shop now',
    image: productBoard
  },
  {
    eyebrow: 'CURATED IOT & ROBOTICS',
    title: 'Boards, sensors & modules ready to ship',
    body: 'Explore Arduino, ESP32, displays, LEDs, and power modules with live stock availability.',
    cta: 'Browse catalog',
    image: productLed
  },
  {
    eyebrow: 'RELIABLE COMPONENTS',
    title: 'Precision sensors & motor drivers in stock',
    body: 'Tested hardware for university labs, prototypes, and production builds.',
    cta: 'Explore parts',
    image: productSensor
  }
]

const POPULAR_CHIPS = [
  { label: 'Arduino', category: 'Arduino Boards' },
  { label: 'ESP Modules', category: 'ESP Modules' },
  { label: 'Sensors', category: 'Sensors' },
  { label: 'Displays', category: 'Displays' },
  { label: 'Motors', category: 'Motors & Drivers' }
]

function getFallbackImage(category) {
  switch (category) {
    case 'Arduino Boards':
    case 'ESP Modules':
      return productBoard
    case 'Sensors':
      return productSensor
    case 'LED & Lighting':
      return productLed
    case 'Motors & Drivers':
      return productMotor
    case 'Displays':
      return productDisplay
    default:
      return productPower
  }
}

function stockBadgeClass(status) {
  if (status === 'In stock') return 'store-stock--in'
  if (status === 'Low stock') return 'store-stock--low'
  return 'store-stock--out'
}

function buildWhatsAppUrl(phone, message) {
  const digits = String(phone || DEFAULT_STORE_SETTINGS.contactPhone).replace(/\D/g, '')
  const normalized = digits.startsWith('0') ? `94${digits.slice(1)}` : digits
  const query = message ? `?text=${encodeURIComponent(message)}` : ''
  return `https://wa.me/${normalized}${query}`
}

function App() {
  const [products, setProducts] = useState([])
  const [settings, setSettings] = useState(DEFAULT_STORE_SETTINGS)
  const [catalogLoading, setCatalogLoading] = useState(isSupabaseConfigured)
  const [catalogError, setCatalogError] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All Categories')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState('newest')
  const [activeSlide, setActiveSlide] = useState(0)
  const [cart, setCart] = useState([])
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [cartOpen, setCartOpen] = useState(false)
  const [cartToast, setCartToast] = useState('')

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveSlide((current) => (current + 1) % HERO_SLIDES.length)
    }, 5500)
    return () => clearInterval(interval)
  }, [])

  const loadCatalog = useCallback(async () => {
    if (!isSupabaseConfigured) {
      return
    }
    try {
      const [prodData, setData] = await Promise.all([fetchProducts(), fetchStoreSettings()])
      setProducts(prodData)
      setSettings(setData)
      setCatalogError('')
    } catch (err) {
      setCatalogError(err.message || 'Unable to load products from the online database.')
    } finally {
      setCatalogLoading(false)
    }
  }, [])

  // Keep storefront synced with the shared online database across all browsers/devices
  useEffect(() => {
    const timer = setTimeout(() => {
      loadCatalog()
    }, 0)
    const unsubProducts = subscribeToTable('products', loadCatalog)
    const unsubSettings = subscribeToTable('store_settings', loadCatalog)
    window.addEventListener('focus', loadCatalog)
    return () => {
      clearTimeout(timer)
      unsubProducts()
      unsubSettings()
      window.removeEventListener('focus', loadCatalog)
    }
  }, [loadCatalog])

  useEffect(() => {
    if (!cartToast) return undefined
    const timer = setTimeout(() => setCartToast(''), 2600)
    return () => clearTimeout(timer)
  }, [cartToast])

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    const list = products.filter((product) => {
      const matchesCategory =
        selectedCategory === 'All Categories' || product.category === selectedCategory
      const matchesQuery =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query) ||
        (product.description || '').toLowerCase().includes(query)
      return matchesCategory && matchesQuery
    })

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'price-asc':
          return Number(a.price) - Number(b.price)
        case 'price-desc':
          return Number(b.price) - Number(a.price)
        case 'name-asc':
          return a.name.localeCompare(b.name)
        default:
          return Number(b.id) - Number(a.id)
      }
    })
  }, [products, selectedCategory, searchQuery, sortBy])

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  )
  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0),
    [cart]
  )

  const scrollToProducts = () => {
    document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handleCategorySelect = (category) => {
    setSelectedCategory(category)
    scrollToProducts()
  }

  const handleAddToCart = (product) => {
    if (product.stockStatus === 'Out of stock') return
    setCart((current) => {
      const existing = current.find((item) => item.id === product.id)
      if (existing) {
        return current.map((item) =>
          item.id === product.id
            ? { ...item, quantity: Math.min(product.stock || 99, item.quantity + 1) }
            : item
        )
      }
      return [...current, { ...product, quantity: 1 }]
    })
    setCartToast(`Added "${product.name}" to cart.`)
  }

  const handleUpdateCartQty = (productId, delta) => {
    setCart((current) =>
      current
        .map((item) =>
          item.id === productId ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    )
  }

  const handleRemoveCartItem = (productId) => {
    setCart((current) => current.filter((item) => item.id !== productId))
  }

  const handleImageError = (category) => (event) => {
    const fallback = getFallbackImage(category)
    if (event.currentTarget.src !== fallback) {
      event.currentTarget.src = fallback
    }
  }

  const whatsappUrl = buildWhatsAppUrl(
    settings.contactPhone,
    `Hi ${settings.storeName || 'Eltronics'}, I have a question about your products.`
  )

  const currentSlide = HERO_SLIDES[activeSlide]

  return (
    <div className="site">
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={scrollToProducts}
        cartCount={cartCount}
        onCartClick={() => setCartOpen(true)}
        selectedCategory={selectedCategory}
        onCategorySelect={handleCategorySelect}
        settings={settings}
      />

      <main className="hero-showcase">
        <div className="hero-showcase-inner">
          <div className="hero-showcase-copy">
            <div className="hero-showcase-eyebrow">{currentSlide.eyebrow}</div>
            <h1>{currentSlide.title}</h1>
            <p className="hero-showcase-subhead">{currentSlide.body}</p>

            <div className="hero-showcase-cta">
              <button type="button" className="hero-cta-primary" onClick={scrollToProducts}>
                <span>{currentSlide.cta}</span>
                <span aria-hidden="true">→</span>
              </button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="whatsapp-btn"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                </svg>
                <span>Message on WhatsApp</span>
              </a>
            </div>

            <div className="hero-popular">
              <span className="hero-popular-label">Popular:</span>
              {POPULAR_CHIPS.map((chip) => (
                <button
                  key={chip.category}
                  type="button"
                  className={`hero-popular-chip ${selectedCategory === chip.category ? 'is-active' : ''}`}
                  onClick={() => handleCategorySelect(chip.category)}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            <div className="hero-slider-controls">
              <button
                type="button"
                className="hero-slider-arrow"
                aria-label="Previous slide"
                onClick={() =>
                  setActiveSlide((current) => (current - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
                }
              >
                ‹
              </button>
              <div className="hero-slider-dots">
                {HERO_SLIDES.map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    className={`hero-slider-dot ${activeSlide === index ? 'active' : ''}`}
                    onClick={() => setActiveSlide(index)}
                    aria-label={`Go to slide ${index + 1}`}
                  />
                ))}
              </div>
              <button
                type="button"
                className="hero-slider-arrow"
                aria-label="Next slide"
                onClick={() => setActiveSlide((current) => (current + 1) % HERO_SLIDES.length)}
              >
                ›
              </button>
            </div>
          </div>

          <div className="hero-showcase-visual">
            <img src={currentSlide.image} alt={currentSlide.title} />
          </div>
        </div>
      </main>

      <section className="trust-strip" aria-label="Store highlights">
        <div className="trust-strip-inner">
          <div className="trust-item">
            <span className="trust-icon" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="1" y="3" width="15" height="13" />
                <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
                <circle cx="5.5" cy="18.5" r="2.5" />
                <circle cx="18.5" cy="18.5" r="2.5" />
              </svg>
            </span>
            <div>
              <strong>Islandwide Delivery</strong>
              <span>Fast courier shipping across Sri Lanka</span>
            </div>
          </div>

          <div className="trust-item">
            <span className="trust-icon" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="23 4 23 10 17 10" />
                <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
              </svg>
            </span>
            <div>
              <strong>Quality Tested</strong>
              <span>Verified components &amp; modules</span>
            </div>
          </div>

          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="trust-item trust-item-link">
            <span className="trust-icon trust-icon--wa" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
              </svg>
            </span>
            <div>
              <strong>WhatsApp Direct</strong>
              <span>Instant chat for orders &amp; inquiries</span>
            </div>
          </a>

          <div className="trust-item">
            <span className="trust-icon" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
            </span>
            <div>
              <strong>Live Stock &amp; Cart</strong>
              <span>Real-time inventory from our store</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section store-catalog" id="products">
        <div className="store-catalog-head">
          <div>
            <h2>{selectedCategory === 'All Categories' ? 'Products' : selectedCategory}</h2>
            <p>
              Showing {filteredProducts.length} of {products.length} product
              {products.length === 1 ? '' : 's'} synced from the Eltronics store catalog.
            </p>
          </div>

          <div className="store-catalog-controls">
            {(selectedCategory !== 'All Categories' || searchQuery.trim()) && (
              <button
                type="button"
                className="ghost small"
                onClick={() => {
                  setSelectedCategory('All Categories')
                  setSearchQuery('')
                }}
              >
                Clear filters
              </button>
            )}
            <select
              className="store-sort-select"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              aria-label="Sort products"
            >
              <option value="newest">Sort: Newest</option>
              <option value="price-asc">Sort: Price low to high</option>
              <option value="price-desc">Sort: Price high to low</option>
              <option value="name-asc">Sort: Name A–Z</option>
            </select>
          </div>
        </div>

        {!isSupabaseConfigured ? (
          <div className="store-empty">
            <h3>Online database not configured</h3>
            <p>
              Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in your{' '}
              <code>.env</code> file (or GitHub Actions secrets for deployment) and rebuild.
            </p>
          </div>
        ) : catalogError ? (
          <div className="store-empty">
            <h3>Unable to load products</h3>
            <p>{catalogError}</p>
            <div>
              <button type="button" className="primary small-button" onClick={loadCatalog}>
                Retry
              </button>
            </div>
          </div>
        ) : catalogLoading ? (
          <div className="store-empty">
            <div className="admin-spinner" aria-hidden="true" style={{ margin: '0 auto' }} />
            <p>Loading live product catalog...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="store-empty">
            <h3>No products found</h3>
            <p>
              Try a different category or search term, or add products from the{' '}
              <Link to="/admin/products">Admin Panel</Link>.
            </p>
          </div>
        ) : (
          <div className="product-grid store-product-grid">
            {filteredProducts.map((product) => {
              const isOut = product.stockStatus === 'Out of stock'
              const imageSrc = product.imageUrl || getFallbackImage(product.category)
              return (
                <article key={product.id} className="clean-product-card">
                  <div className="clean-product-media">
                    <button
                      type="button"
                      className="clean-product-image-btn"
                      onClick={() => setSelectedProduct(product)}
                      aria-label={`View details for ${product.name}`}
                    >
                      <img
                        src={imageSrc}
                        alt={product.name}
                        onError={handleImageError(product.category)}
                      />
                    </button>

                    {isOut && (
                      <span className="clean-stock-tag clean-stock-tag--out">Out of stock</span>
                    )}
                  </div>

                  <button
                    type="button"
                    className="clean-product-title"
                    onClick={() => setSelectedProduct(product)}
                  >
                    {product.name}
                  </button>

                  <div className="clean-product-price">
                    {formatCurrency(product.price, settings.currency)}
                  </div>

                  <div className="clean-card-actions">
                    <button
                      type="button"
                      className="clean-quick-view-btn"
                      onClick={() => setSelectedProduct(product)}
                    >
                      Quick View
                    </button>
                    <button
                      type="button"
                      className="clean-add-cart-btn"
                      disabled={isOut}
                      onClick={() => handleAddToCart(product)}
                    >
                      {isOut ? 'Out of Stock' : 'Add to Cart'}
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      {cartToast && <div className="store-toast">{cartToast}</div>}

      <AdminModal
        open={Boolean(selectedProduct)}
        title={selectedProduct?.name || 'Product Details'}
        subtitle={selectedProduct ? selectedProduct.category : ''}
        onClose={() => setSelectedProduct(null)}
        footer={
          <>
            <button type="button" className="ghost" onClick={() => setSelectedProduct(null)}>
              Close
            </button>
            <button
              type="button"
              className="primary"
              disabled={selectedProduct?.stockStatus === 'Out of stock'}
              onClick={() => {
                if (selectedProduct) {
                  handleAddToCart(selectedProduct)
                }
                setSelectedProduct(null)
              }}
            >
              {selectedProduct?.stockStatus === 'Out of stock' ? 'Out of Stock' : 'Add to Cart'}
            </button>
          </>
        }
      >
        {selectedProduct && (
          <div className="store-detail-layout">
            <div className="store-detail-image">
              <img
                src={selectedProduct.imageUrl || getFallbackImage(selectedProduct.category)}
                alt={selectedProduct.name}
                onError={handleImageError(selectedProduct.category)}
              />
            </div>
            <div className="store-detail-info">
              <div className="store-badge-row">
                <span className="store-category-pill">{selectedProduct.category}</span>
                <span className={`store-stock-pill ${stockBadgeClass(selectedProduct.stockStatus)}`}>
                  {selectedProduct.stockStatus}
                </span>
              </div>
              <div className="store-detail-price">
                {formatCurrency(selectedProduct.price, settings.currency)}
              </div>
              <p className="store-detail-desc">
                {selectedProduct.description || 'Quality electronic component from Eltronics.'}
              </p>
              <div className="store-detail-meta">
                <div>
                  <span>Availability</span>
                  <strong>
                    {selectedProduct.stockStatus === 'Out of stock'
                      ? 'Out of stock'
                      : `${selectedProduct.stock} units available`}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        )}
      </AdminModal>

      <AdminModal
        open={cartOpen}
        title={`Shopping Cart (${cartCount})`}
        subtitle="Review items before checkout."
        onClose={() => setCartOpen(false)}
        footer={
          <>
            <button type="button" className="ghost" onClick={() => setCartOpen(false)}>
              Continue Shopping
            </button>
            {cart.length > 0 && (
              <button
                type="button"
                className="primary"
                onClick={() => {
                  setCart([])
                  setCartOpen(false)
                  setCartToast('Cart cleared. Contact us on WhatsApp to complete your order.')
                }}
              >
                Clear Cart
              </button>
            )}
          </>
        }
      >
        {cart.length === 0 ? (
          <div className="admin-empty-inline">Your cart is empty. Add products to get started.</div>
        ) : (
          <div className="store-cart-list">
            {cart.map((item) => (
              <div key={item.id} className="store-cart-item">
                <img
                  src={item.imageUrl || getFallbackImage(item.category)}
                  alt={item.name}
                  onError={handleImageError(item.category)}
                />
                <div className="store-cart-meta">
                  <strong>{item.name}</strong>
                  <span>{formatCurrency(item.price, settings.currency)}</span>
                </div>
                <div className="admin-qty-stepper">
                  <button type="button" onClick={() => handleUpdateCartQty(item.id, -1)}>
                    −
                  </button>
                  <span>{item.quantity}</span>
                  <button type="button" onClick={() => handleUpdateCartQty(item.id, 1)}>
                    +
                  </button>
                </div>
                <button
                  type="button"
                  className="ghost small admin-action-danger"
                  onClick={() => handleRemoveCartItem(item.id)}
                >
                  Remove
                </button>
              </div>
            ))}
            <div className="store-cart-total">
              <span>Estimated Total</span>
              <strong>{formatCurrency(cartTotal, settings.currency)}</strong>
            </div>
          </div>
        )}
      </AdminModal>

      <Footer />
    </div>
  )
}

export default App
