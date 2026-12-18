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
import { useAuth } from './contexts/AuthContext'
import { DEFAULT_STORE_SETTINGS } from './data/adminSeed'
import { isSupabaseConfigured } from './lib/supabaseClient'
import {
  fetchProducts,
  fetchStoreSettings,
  formatCurrency,
  subscribeToTable
} from './data/adminStore'

const CATEGORIES = [
  {
    title: 'All Categories',
    subs: ['Best sellers', 'New arrivals', 'Top rated']
  },
  {
    title: 'Arduino Boards',
    subs: ['Uno', 'Nano', 'Mega', 'Starter kits']
  },
  {
    title: 'ESP Modules',
    subs: ['ESP8266', 'ESP32', 'ESP32-S3', 'Dev kits']
  },
  {
    title: 'Sensors',
    subs: ['Temperature', 'Gas', 'Motion', 'Light']
  },
  {
    title: 'LED & Lighting',
    subs: ['RGB strips', 'Matrices', 'NeoPixels', 'Controllers']
  },
  {
    title: 'Displays',
    subs: ['OLED', 'TFT', 'LCD', 'Drivers']
  },
  {
    title: 'Motors & Drivers',
    subs: ['DC motors', 'Steppers', 'H-bridges', 'ESC']
  },
  {
    title: 'Power & Charging',
    subs: ['LiPo', 'Buck converters', 'USB-C', 'Adapters']
  },
  {
    title: 'Prototyping',
    subs: ['Breadboards', 'Jumpers', 'Headers', 'Enclosures']
  },
  {
    title: 'Tools & Testers',
    subs: ['Soldering', 'Multimeters', 'Crimpers', 'Hand tools']
  }
]

const HERO_SLIDES = [
  {
    eyebrow: 'Welcome Deals',
    title: 'Shop IoT essentials with marketplace pricing.',
    body: 'Arduino, ESP, sensors, modules, LED, and power kits in one place.',
    cta: 'Shop now',
    image: productBoard
  },
  {
    eyebrow: 'Bundle Offers',
    title: 'Starter kits that ship with wiring guides.',
    body: 'Build faster with curated IoT packs and verified components.',
    cta: 'View bundles',
    image: productLed
  }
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

function App() {
  const { isAuthenticated, isAdmin, user, signOut } = useAuth()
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
    }, 5000)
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

  return (
    <div className="site">
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={scrollToProducts}
        cartCount={cartCount}
        onCartClick={() => setCartOpen(true)}
        onAllCategoriesClick={() => handleCategorySelect('All Categories')}
      />

      <main className="hero">
        <aside className="category-rail">
          <ul>
            {CATEGORIES.map((cat) => (
              <li
                key={cat.title}
                className={selectedCategory === cat.title ? 'active' : ''}
                onClick={() => handleCategorySelect(cat.title)}
              >
                <span>{cat.title}</span>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="9 18 15 12 9 6"></polyline>
                </svg>
                <div className="submenu">
                  {cat.subs.map((sub) => (
                    <span key={sub}>{sub}</span>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </aside>

        <div className="hero-center">
          <div className="hero-banner">
            {HERO_SLIDES.map((slide, index) => (
              <div key={index} className={`hero-slide ${activeSlide === index ? 'active' : ''}`}>
                <div className="hero-copy">
                  <div className="eyebrow">{slide.eyebrow}</div>
                  <h1>{slide.title}</h1>
                  <p className="subhead">{slide.body}</p>
                  <div className="cta-row">
                    <button type="button" className="primary" onClick={scrollToProducts}>
                      {slide.cta}
                    </button>
                    <button type="button" className="ghost" onClick={scrollToProducts}>
                      Learn more
                    </button>
                  </div>
                </div>
                <div className="hero-image">
                  <img src={slide.image} alt="" />
                </div>
              </div>
            ))}
            <div className="carousel-controls">
              {HERO_SLIDES.map((_, index) => (
                <button
                  key={index}
                  className={`dot ${activeSlide === index ? 'active' : ''}`}
                  onClick={() => setActiveSlide(index)}
                  aria-label={`Go to slide ${index + 1}`}
                />
              ))}
            </div>
          </div>
        </div>

        <aside className="hero-right">
          <div className="side-card">
            <div className="side-label">Your Account</div>
            {isAuthenticated ? (
              <>
                <h3>
                  Welcome, {user?.user_metadata?.full_name || user?.email || 'Customer'}
                </h3>
                {isAdmin && (
                  <Link to="/admin/dashboard" className="primary ghost-link auth-inline-link">
                    Go to Admin Panel
                  </Link>
                )}
                <button type="button" className="ghost small" onClick={signOut}>
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <h3>Sign in for the best experience</h3>
                <Link to="/signin" className="primary ghost-link auth-inline-link">
                  Sign In Securely
                </Link>
                <Link to="/create-account" className="ghost ghost-link small">
                  Create an Account
                </Link>
              </>
            )}
          </div>
          <div className="side-card dark">
            <div className="side-label">Become a Seller</div>
            <h3>Join our marketplace</h3>
            <p>Reach thousands of builders and hobbyists.</p>
            <button type="button" className="ghost">
              Apply Now
            </button>
          </div>
        </aside>
      </main>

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
                <article key={product.id} className="product-card store-product-card">
                  <div
                    className="product-thumb store-product-thumb"
                    onClick={() => setSelectedProduct(product)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        setSelectedProduct(product)
                      }
                    }}
                  >
                    <img
                      src={imageSrc}
                      alt={product.name}
                      onError={handleImageError(product.category)}
                    />
                  </div>

                  <div className="store-badge-row">
                    <span className="store-category-pill">{product.category}</span>
                    <span className={`store-stock-pill ${stockBadgeClass(product.stockStatus)}`}>
                      {product.stockStatus}
                    </span>
                  </div>

                  <div className="store-product-body">
                    <h3 className="product-name store-product-title">{product.name}</h3>
                    <p className="store-product-desc">
                      {product.description || 'Quality electronic component from Eltronics.'}
                    </p>
                  </div>

                  <div className="store-price-block">
                    <div className="price">{formatCurrency(product.price, settings.currency)}</div>
                    <div className="store-qty-label">
                      {isOut ? 'Currently unavailable' : `${product.stock} in stock`}
                    </div>
                  </div>

                  <div className="store-card-actions">
                    <button
                      type="button"
                      className="ghost small"
                      onClick={() => setSelectedProduct(product)}
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      className="primary small-button store-add-btn"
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
                  <span>Category</span>
                  <strong>{selectedProduct.category}</strong>
                </div>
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
                  setCartToast('Cart cleared. Contact us to complete your order.')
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
