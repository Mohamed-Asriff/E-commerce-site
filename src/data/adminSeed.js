export const adminCredentials = {
  email: 'mohamedasriff2003@gmail.com',
  password: 'DM.Asriff@2003'
}

export const PRODUCT_CATEGORIES = [
  'Arduino Boards',
  'ESP Modules',
  'Sensors',
  'LED & Lighting',
  'Displays',
  'Motors & Drivers',
  'Power & Charging',
  'Tools & Testers'
]

export const ORDER_STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled']
export const PAYMENT_STATUSES = ['Paid', 'Pending', 'Refunded']
export const CUSTOMER_SEGMENTS = ['VIP', 'Regular', 'New']
export const CUSTOMER_STATUSES = ['Active', 'Blocked']

export const initialProducts = [
  {
    id: 1,
    name: 'Arduino Uno R4 WiFi',
    sku: 'CC-ARD-001',
    category: 'Arduino Boards',
    price: 9499,
    stock: 18,
    lowStockThreshold: 5,
    stockStatus: 'In stock',
    imageUrl: 'https://placehold.co/120x120/png?text=Arduino',
    description: 'WiFi-enabled development board for IoT prototyping.'
  },
  {
    id: 2,
    name: 'ESP32-S3 Dev Board',
    sku: 'CC-ESP-014',
    category: 'ESP Modules',
    price: 1799,
    stock: 32,
    lowStockThreshold: 6,
    stockStatus: 'In stock',
    imageUrl: 'https://placehold.co/120x120/png?text=ESP32',
    description: 'High-performance dual-core module with USB-C support.'
  },
  {
    id: 3,
    name: 'DHT22 Temperature Sensor',
    sku: 'CC-SEN-022',
    category: 'Sensors',
    price: 420,
    stock: 0,
    lowStockThreshold: 10,
    stockStatus: 'Out of stock',
    imageUrl: 'https://placehold.co/120x120/png?text=Sensor',
    description: 'Reliable digital temperature and humidity sensor.'
  },
  {
    id: 4,
    name: 'RGB LED Strip 5m',
    sku: 'CC-LED-008',
    category: 'LED & Lighting',
    price: 356.37,
    stock: 4,
    lowStockThreshold: 8,
    stockStatus: 'Low stock',
    imageUrl: 'https://placehold.co/120x120/png?text=LED',
    description: 'Flexible addressable lighting for displays and custom builds.'
  },
  {
    id: 5,
    name: '0.96" OLED Display I2C',
    sku: 'CC-DSP-005',
    category: 'Displays',
    price: 1150,
    stock: 22,
    lowStockThreshold: 5,
    stockStatus: 'In stock',
    imageUrl: 'https://placehold.co/120x120/png?text=OLED',
    description: 'Crisp 128x64 monochrome OLED display with I2C interface.'
  },
  {
    id: 6,
    name: 'L298N Motor Driver Module',
    sku: 'CC-MTR-011',
    category: 'Motors & Drivers',
    price: 890,
    stock: 3,
    lowStockThreshold: 6,
    stockStatus: 'Low stock',
    imageUrl: 'https://placehold.co/120x120/png?text=Motor',
    description: 'Dual H-bridge driver for DC and stepper robotics motors.'
  },
  {
    id: 7,
    name: 'LM2596 DC-DC Buck Converter',
    sku: 'CC-PWR-019',
    category: 'Power & Charging',
    price: 495,
    stock: 45,
    lowStockThreshold: 10,
    stockStatus: 'In stock',
    imageUrl: 'https://placehold.co/120x120/png?text=Power',
    description: 'Adjustable step-down voltage regulator module (3A).'
  },
  {
    id: 8,
    name: 'Digital Multimeter Pro',
    sku: 'CC-TOL-003',
    category: 'Tools & Testers',
    price: 5250,
    stock: 7,
    lowStockThreshold: 4,
    stockStatus: 'In stock',
    imageUrl: 'https://placehold.co/120x120/png?text=Meter',
    description: 'Auto-ranging multimeter for bench testing and diagnostics.'
  }
]

export const initialCustomers = [
  {
    id: 501,
    fullName: 'Kasun Perera',
    email: 'kasun@example.com',
    phone: '+94 77 100 1001',
    address: '42 Galle Road, Colombo 03',
    city: 'Colombo',
    segment: 'VIP',
    status: 'Active',
    joinedAt: '2026-03-14',
    notes: 'Orders Arduino kits monthly for university robotics lab.'
  },
  {
    id: 502,
    fullName: 'Nimali Silva',
    email: 'nimali@example.com',
    phone: '+94 77 100 1002',
    address: '18 Peradeniya Road, Kandy',
    city: 'Kandy',
    segment: 'Regular',
    status: 'Active',
    joinedAt: '2026-04-22',
    notes: 'Prefers express courier delivery.'
  },
  {
    id: 503,
    fullName: 'Tharindu Jayasuriya',
    email: 'tharindu@example.com',
    phone: '+94 77 100 1003',
    address: '91 Matara Road, Galle',
    city: 'Galle',
    segment: 'VIP',
    status: 'Active',
    joinedAt: '2026-02-09',
    notes: 'Bulk buyer for LED and smart lighting installations.'
  },
  {
    id: 504,
    fullName: 'Aisha Rahman',
    email: 'aisha@example.com',
    phone: '+94 71 445 8820',
    address: '7 Lake Drive, Colombo 08',
    city: 'Colombo',
    segment: 'New',
    status: 'Active',
    joinedAt: '2026-07-08',
    notes: 'Interested in ESP32 home automation sensors.'
  },
  {
    id: 505,
    fullName: 'Dinesh Fernando',
    email: 'dinesh@example.com',
    phone: '+94 76 312 7741',
    address: '105 Negombo Road, Wattala',
    city: 'Wattala',
    segment: 'Regular',
    status: 'Blocked',
    joinedAt: '2026-01-19',
    notes: 'Two unpaid COD returns — follow up before next dispatch.'
  }
]

export const initialOrders = [
  {
    id: 1001,
    customer: 'Kasun Perera',
    email: 'kasun@example.com',
    itemName: 'Arduino Uno R4 WiFi',
    quantity: 2,
    total: 18998,
    contactNumber: '+94 77 100 1001',
    shippingAddress: '42 Galle Road, Colombo 03',
    status: 'Delivered',
    paymentStatus: 'Paid',
    date: '2026-07-13',
    notes: 'Delivered to lab reception.'
  },
  {
    id: 1002,
    customer: 'Nimali Silva',
    email: 'nimali@example.com',
    itemName: 'ESP32-S3 Dev Board',
    quantity: 1,
    total: 1799,
    contactNumber: '+94 77 100 1002',
    shippingAddress: '18 Peradeniya Road, Kandy',
    status: 'Shipped',
    paymentStatus: 'Paid',
    date: '2026-07-12',
    notes: 'Tracking #EL-48219.'
  },
  {
    id: 1003,
    customer: 'Tharindu Jayasuriya',
    email: 'tharindu@example.com',
    itemName: 'RGB LED Strip 5m',
    quantity: 4,
    total: 1425.48,
    contactNumber: '+94 77 100 1003',
    shippingAddress: '91 Matara Road, Galle',
    status: 'Processing',
    paymentStatus: 'Paid',
    date: '2026-07-11',
    notes: 'Include controller wiring sheet.'
  },
  {
    id: 1004,
    customer: 'Aisha Rahman',
    email: 'aisha@example.com',
    itemName: '0.96" OLED Display I2C',
    quantity: 3,
    total: 3450,
    contactNumber: '+94 71 445 8820',
    shippingAddress: '7 Lake Drive, Colombo 08',
    status: 'Pending',
    paymentStatus: 'Pending',
    date: '2026-07-15',
    notes: 'Cash on delivery requested.'
  },
  {
    id: 1005,
    customer: 'Kasun Perera',
    email: 'kasun@example.com',
    itemName: 'Digital Multimeter Pro',
    quantity: 1,
    total: 5250,
    contactNumber: '+94 77 100 1001',
    shippingAddress: '42 Galle Road, Colombo 03',
    status: 'Pending',
    paymentStatus: 'Paid',
    date: '2026-07-15',
    notes: 'Pack with anti-static wrap.'
  },
  {
    id: 1006,
    customer: 'Dinesh Fernando',
    email: 'dinesh@example.com',
    itemName: 'L298N Motor Driver Module',
    quantity: 2,
    total: 1780,
    contactNumber: '+94 76 312 7741',
    shippingAddress: '105 Negombo Road, Wattala',
    status: 'Cancelled',
    paymentStatus: 'Refunded',
    date: '2026-07-09',
    notes: 'Cancelled by customer before dispatch.'
  }
]

export const initialSettings = {
  storeName: 'Eltronics',
  supportEmail: 'support@eltronics.lk',
  contactPhone: '0754558689',
  currency: 'LKR',
  defaultLowStockThreshold: 5,
  lowStockAlerts: true,
  orderAlerts: true
}
