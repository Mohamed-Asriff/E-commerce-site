-- Eltronics Supabase Schema, RLS Policies, Realtime, and Seed Data
-- Run this script in Supabase Dashboard -> SQL Editor.
-- It is idempotent and safe to run more than once.

-- =========================================================
-- 1. Admin users allowlist & helper function
-- =========================================================
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE user_id = auth.uid()
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- =========================================================
-- 2. Application tables
-- =========================================================
CREATE TABLE IF NOT EXISTS public.products (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  sku TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL DEFAULT 'Arduino Boards',
  price NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (price >= 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  low_stock_threshold INTEGER NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
  image_url TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.customers (
  id BIGSERIAL PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  segment TEXT NOT NULL DEFAULT 'New' CHECK (segment IN ('VIP', 'Regular', 'New')),
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Blocked')),
  joined_at DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.orders (
  id BIGSERIAL PRIMARY KEY,
  customer_name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  item_name TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  total NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (total >= 0),
  contact_number TEXT NOT NULL DEFAULT '',
  shipping_address TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Pending'
    CHECK (status IN ('Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled')),
  payment_status TEXT NOT NULL DEFAULT 'Pending'
    CHECK (payment_status IN ('Paid', 'Pending', 'Refunded')),
  order_date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.store_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  store_name TEXT NOT NULL DEFAULT 'Eltronics',
  support_email TEXT NOT NULL DEFAULT 'support@eltronics.lk',
  contact_phone TEXT NOT NULL DEFAULT '0754558689',
  currency TEXT NOT NULL DEFAULT 'LKR',
  default_low_stock_threshold INTEGER NOT NULL DEFAULT 5 CHECK (default_low_stock_threshold >= 0),
  low_stock_alerts BOOLEAN NOT NULL DEFAULT TRUE,
  order_alerts BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_date ON public.orders(order_date);
CREATE INDEX IF NOT EXISTS idx_customers_segment ON public.customers(segment);

-- =========================================================
-- 3. Automatic updated_at triggers
-- =========================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_customers_updated_at ON public.customers;
CREATE TRIGGER trg_customers_updated_at
  BEFORE UPDATE ON public.customers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_store_settings_updated_at ON public.store_settings;
CREATE TRIGGER trg_store_settings_updated_at
  BEFORE UPDATE ON public.store_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========================================================
-- 4. Grants & Row Level Security (RLS) policies
-- =========================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Public storefront read access (filtered further by RLS)
GRANT SELECT ON TABLE public.products, public.store_settings TO anon, authenticated;

-- Authenticated write / admin table privileges (enforced by RLS is_admin())
GRANT INSERT, UPDATE, DELETE ON TABLE public.products, public.store_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.customers, public.orders TO authenticated;
GRANT SELECT ON TABLE public.admin_users TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

-- admin_users: users can only read their own membership row
DROP POLICY IF EXISTS "admin_users_select_self" ON public.admin_users;
CREATE POLICY "admin_users_select_self"
  ON public.admin_users FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- products: public read, admin-only write
DROP POLICY IF EXISTS "products_public_read" ON public.products;
CREATE POLICY "products_public_read"
  ON public.products FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "products_admin_insert" ON public.products;
CREATE POLICY "products_admin_insert"
  ON public.products FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "products_admin_update" ON public.products;
CREATE POLICY "products_admin_update"
  ON public.products FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "products_admin_delete" ON public.products;
CREATE POLICY "products_admin_delete"
  ON public.products FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- store_settings: public read, admin-only write
DROP POLICY IF EXISTS "settings_public_read" ON public.store_settings;
CREATE POLICY "settings_public_read"
  ON public.store_settings FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "settings_admin_insert" ON public.store_settings;
CREATE POLICY "settings_admin_insert"
  ON public.store_settings FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "settings_admin_update" ON public.store_settings;
CREATE POLICY "settings_admin_update"
  ON public.store_settings FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- customers: strictly admin-only (protects PII)
DROP POLICY IF EXISTS "customers_admin_select" ON public.customers;
CREATE POLICY "customers_admin_select"
  ON public.customers FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "customers_admin_insert" ON public.customers;
CREATE POLICY "customers_admin_insert"
  ON public.customers FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "customers_admin_update" ON public.customers;
CREATE POLICY "customers_admin_update"
  ON public.customers FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "customers_admin_delete" ON public.customers;
CREATE POLICY "customers_admin_delete"
  ON public.customers FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- orders: strictly admin-only
DROP POLICY IF EXISTS "orders_admin_select" ON public.orders;
CREATE POLICY "orders_admin_select"
  ON public.orders FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "orders_admin_insert" ON public.orders;
CREATE POLICY "orders_admin_insert"
  ON public.orders FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "orders_admin_update" ON public.orders;
CREATE POLICY "orders_admin_update"
  ON public.orders FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "orders_admin_delete" ON public.orders;
CREATE POLICY "orders_admin_delete"
  ON public.orders FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- =========================================================
-- 5. Enable Realtime replication (safe if already added)
-- =========================================================
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['products', 'customers', 'orders', 'store_settings']
  LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = tbl
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    END IF;
  END LOOP;
END $$;

-- =========================================================
-- 6. Initial seed data (idempotent)
-- =========================================================
INSERT INTO public.store_settings (
  id, store_name, support_email, contact_phone, currency,
  default_low_stock_threshold, low_stock_alerts, order_alerts
) VALUES (
  1, 'Eltronics', 'support@eltronics.lk', '0754558689', 'LKR', 5, TRUE, TRUE
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.products (
  name, sku, category, price, stock, low_stock_threshold, image_url, description
) VALUES
  ('Arduino Uno R4 WiFi', 'CC-ARD-001', 'Arduino Boards', 9499, 18, 5, 'https://placehold.co/120x120/png?text=Arduino', 'WiFi-enabled development board for IoT prototyping.'),
  ('ESP32-S3 Dev Board', 'CC-ESP-014', 'ESP Modules', 1799, 32, 6, 'https://placehold.co/120x120/png?text=ESP32', 'High-performance dual-core module with USB-C support.'),
  ('DHT22 Temperature Sensor', 'CC-SEN-022', 'Sensors', 420, 0, 10, 'https://placehold.co/120x120/png?text=Sensor', 'Reliable digital temperature and humidity sensor.'),
  ('RGB LED Strip 5m', 'CC-LED-008', 'LED & Lighting', 356.37, 4, 8, 'https://placehold.co/120x120/png?text=LED', 'Flexible addressable lighting for displays and custom builds.'),
  ('0.96" OLED Display I2C', 'CC-DSP-005', 'Displays', 1150, 22, 5, 'https://placehold.co/120x120/png?text=OLED', 'Crisp 128x64 monochrome OLED display with I2C interface.'),
  ('L298N Motor Driver Module', 'CC-MTR-011', 'Motors & Drivers', 890, 3, 6, 'https://placehold.co/120x120/png?text=Motor', 'Dual H-bridge driver for DC and stepper robotics motors.'),
  ('LM2596 DC-DC Buck Converter', 'CC-PWR-019', 'Power & Charging', 495, 45, 10, 'https://placehold.co/120x120/png?text=Power', 'Adjustable step-down voltage regulator module (3A).'),
  ('Digital Multimeter Pro', 'CC-TOL-003', 'Tools & Testers', 5250, 7, 4, 'https://placehold.co/120x120/png?text=Meter', 'Auto-ranging multimeter for bench testing and diagnostics.')
ON CONFLICT (sku) DO NOTHING;

INSERT INTO public.customers (
  full_name, email, phone, address, city, segment, status, joined_at, notes
) VALUES
  ('Kasun Perera', 'kasun@example.com', '+94 77 100 1001', '42 Galle Road, Colombo 03', 'Colombo', 'VIP', 'Active', '2026-03-14', 'Orders Arduino kits monthly for university robotics lab.'),
  ('Nimali Silva', 'nimali@example.com', '+94 77 100 1002', '18 Peradeniya Road, Kandy', 'Kandy', 'Regular', 'Active', '2026-04-22', 'Prefers express courier delivery.'),
  ('Tharindu Jayasuriya', 'tharindu@example.com', '+94 77 100 1003', '91 Matara Road, Galle', 'Galle', 'VIP', 'Active', '2026-02-09', 'Bulk buyer for LED and smart lighting installations.'),
  ('Aisha Rahman', 'aisha@example.com', '+94 71 445 8820', '7 Lake Drive, Colombo 08', 'Colombo', 'New', 'Active', '2026-07-08', 'Interested in ESP32 home automation sensors.'),
  ('Dinesh Fernando', 'dinesh@example.com', '+94 76 312 7741', '105 Negombo Road, Wattala', 'Wattala', 'Regular', 'Blocked', '2026-01-19', 'Two unpaid COD returns — follow up before next dispatch.')
ON CONFLICT (email) DO NOTHING;

INSERT INTO public.orders (
  customer_name, email, item_name, quantity, total, contact_number,
  shipping_address, status, payment_status, order_date, notes
)
SELECT * FROM (VALUES
  ('Kasun Perera', 'kasun@example.com', 'Arduino Uno R4 WiFi', 2, 18998::NUMERIC(12,2), '+94 77 100 1001', '42 Galle Road, Colombo 03', 'Delivered', 'Paid', '2026-07-13'::DATE, 'Delivered to lab reception.'),
  ('Nimali Silva', 'nimali@example.com', 'ESP32-S3 Dev Board', 1, 1799::NUMERIC(12,2), '+94 77 100 1002', '18 Peradeniya Road, Kandy', 'Shipped', 'Paid', '2026-07-12'::DATE, 'Tracking #EL-48219.'),
  ('Tharindu Jayasuriya', 'tharindu@example.com', 'RGB LED Strip 5m', 4, 1425.48::NUMERIC(12,2), '+94 77 100 1003', '91 Matara Road, Galle', 'Processing', 'Paid', '2026-07-11'::DATE, 'Include controller wiring sheet.'),
  ('Aisha Rahman', 'aisha@example.com', '0.96" OLED Display I2C', 3, 3450::NUMERIC(12,2), '+94 71 445 8820', '7 Lake Drive, Colombo 08', 'Pending', 'Pending', '2026-07-15'::DATE, 'Cash on delivery requested.'),
  ('Kasun Perera', 'kasun@example.com', 'Digital Multimeter Pro', 1, 5250::NUMERIC(12,2), '+94 77 100 1001', '42 Galle Road, Colombo 03', 'Pending', 'Paid', '2026-07-15'::DATE, 'Pack with anti-static wrap.'),
  ('Dinesh Fernando', 'dinesh@example.com', 'L298N Motor Driver Module', 2, 1780::NUMERIC(12,2), '+94 76 312 7741', '105 Negombo Road, Wattala', 'Cancelled', 'Refunded', '2026-07-09'::DATE, 'Cancelled by customer before dispatch.')
) AS seed_orders(customer_name, email, item_name, quantity, total, contact_number, shipping_address, status, payment_status, order_date, notes)
WHERE NOT EXISTS (SELECT 1 FROM public.orders LIMIT 1);

-- =========================================================
-- 7. Auto-create customer record when a user registers
-- =========================================================
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  meta JSONB := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
  derived_name TEXT := COALESCE(
    NULLIF(TRIM(meta->>'full_name'), ''),
    SPLIT_PART(COALESCE(NEW.email, ''), '@', 1),
    'Customer'
  );
BEGIN
  IF NEW.email IS NOT NULL THEN
    INSERT INTO public.customers (
      full_name,
      email,
      phone,
      address,
      city,
      segment,
      status,
      joined_at,
      notes
    ) VALUES (
      derived_name,
      LOWER(TRIM(NEW.email)),
      COALESCE(TRIM(meta->>'phone'), ''),
      COALESCE(TRIM(meta->>'address'), ''),
      COALESCE(TRIM(meta->>'city'), ''),
      'New',
      'Active',
      CURRENT_DATE,
      'Registered via storefront sign-up.'
    )
    ON CONFLICT (email) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- =========================================================
-- 8. Grant admin access to your Supabase Auth user
-- =========================================================
-- First create your admin user in:
--   Supabase Dashboard -> Authentication -> Users -> Add user
-- Then run (replacing the email with your admin email):
--
-- INSERT INTO public.admin_users (user_id, email, role)
-- SELECT id, email, 'admin'
-- FROM auth.users
-- WHERE lower(email) = lower('your-admin-email@example.com')
-- ON CONFLICT (user_id) DO NOTHING;
