/*
# Softgear B2B storefront schema

1. New Tables
- `fx_settings` — single-row global config: currency FX rates (base RMB rates with the 1.06x payment buffer applied), freight RMB/kg rates per destination (with 15% weight buffer baked in), small-parcel rate under 10kg, crafting buffer multiplier.
- `products` — B2B catalog items: factory item code, category, gsm, subtitle, base price RMB, unit weight, MOQ, factory name, sizes with height guide, image filenames.
- `product_colors` — colors per product: English + Chinese names, hex for 2D designer, thumb/main image filenames.
- `crafting_addons` — active print/embroidery add-ons with buffered RMB prices and MOQ.
- `orders` — customer orders: contact, destination, itemized mix-and-match lines with addons and design JSON, freight snapshot, promo code, status, tracking number.

2. Security
- RLS enabled on all tables.
- Single-tenant no-auth app: policies TO anon, authenticated. Products/colors/addons/fx readable by anyone; writes intended only for the PIN-gated admin panel (client-side gate, documented limitation).
- Orders: anyone can insert (checkout) and read (needed for the public Track Order lookup by order/tracking number); updates allowed for admin status/tracking updates.

3. Notes
- Data seeded in a follow-up migration.
*/

CREATE TABLE IF NOT EXISTS fx_settings (
  id text PRIMARY KEY DEFAULT 'default',
  fx_multiplier numeric NOT NULL DEFAULT 1.06,
  crafting_buffer numeric NOT NULL DEFAULT 1.20,
  weight_buffer numeric NOT NULL DEFAULT 0.15,
  rates jsonb NOT NULL DEFAULT '{}'::jsonb,
  freight jsonb NOT NULL DEFAULT '{}'::jsonb,
  small_parcel jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id text PRIMARY KEY,
  item_code text NOT NULL,
  name text NOT NULL,
  category text NOT NULL,
  gsm int NOT NULL,
  subtitle text NOT NULL DEFAULT '',
  base_price_rmb numeric NOT NULL,
  unit_weight_g int NOT NULL,
  moq int NOT NULL DEFAULT 31,
  factory text NOT NULL DEFAULT '',
  sizes jsonb NOT NULL DEFAULT '[]'::jsonb,
  images jsonb NOT NULL DEFAULT '{}'::jsonb,
  sample_pack boolean NOT NULL DEFAULT true,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS product_colors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id text NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  name_en text NOT NULL,
  name_zh text NOT NULL,
  hex text NOT NULL DEFAULT '#cccccc',
  variant text NOT NULL DEFAULT 'adult',
  sort_order int NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS crafting_addons (
  code text PRIMARY KEY,
  name_en text NOT NULL,
  name_zh text NOT NULL,
  placement_en text NOT NULL DEFAULT '',
  placement_zh text NOT NULL DEFAULT '',
  price_rmb numeric NOT NULL,
  moq int NOT NULL DEFAULT 31,
  active boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text UNIQUE NOT NULL,
  email text NOT NULL DEFAULT '',
  org_name text NOT NULL DEFAULT '',
  country_code text NOT NULL,
  currency text NOT NULL,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  addons jsonb NOT NULL DEFAULT '[]'::jsonb,
  designs jsonb NOT NULL DEFAULT '[]'::jsonb,
  subtotal_rmb numeric NOT NULL DEFAULT 0,
  total_local numeric NOT NULL DEFAULT 0,
  freight jsonb NOT NULL DEFAULT '{}'::jsonb,
  promo text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Artwork Confirmed',
  tracking_number text NOT NULL DEFAULT '',
  tracking_carrier text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE fx_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_colors ENABLE ROW LEVEL SECURITY;
ALTER TABLE crafting_addons ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON fx_settings, products, product_colors, crafting_addons TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON orders TO anon, authenticated;

DROP POLICY IF EXISTS "public read fx" ON fx_settings;
CREATE POLICY "public read fx" ON fx_settings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "admin write fx" ON fx_settings;
CREATE POLICY "admin write fx" ON fx_settings FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public read products" ON products;
CREATE POLICY "public read products" ON products FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "admin write products" ON products;
CREATE POLICY "admin write products" ON products FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public read colors" ON product_colors;
CREATE POLICY "public read colors" ON product_colors FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "admin write colors" ON product_colors;
CREATE POLICY "admin write colors" ON product_colors FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public read addons" ON crafting_addons;
CREATE POLICY "public read addons" ON crafting_addons FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "admin write addons" ON crafting_addons;
CREATE POLICY "admin write addons" ON crafting_addons FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public read orders" ON orders;
CREATE POLICY "public read orders" ON orders FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public insert orders" ON orders;
CREATE POLICY "public insert orders" ON orders FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "admin update orders" ON orders;
CREATE POLICY "admin update orders" ON orders FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
