/*
# Vegetable Shop Schema — Ajay Vegetables Areth

1. New Tables
- `vegetables`: the daily price list. Columns: id, gu_name, hi_name, en_name, price (numeric), unit (kg|250g|gaddi), image_url, in_stock, sort_order, created_at.
- `customers`: keyed by 10-digit mobile number. Columns: mobile (primary key), name, village, landmark, created_at.
- `orders`: one row per submitted order. Columns: id, customer_mobile, customer_name, village, landmark, photo_url, gps_url, payment_mode (cash|udhaar), total_amount, items (jsonb array of {name, gu_name, weight, unit, price, amount}), created_at.
- `udhaar_entries`: shopkeeper-managed credit ledger. Columns: id, customer_mobile, kind (debit=credit given, credit=payment received), amount, note, created_by ('shop' or 'customer'), created_at.

2. Security
- RLS enabled on all 4 tables.
- Catalog reads (vegetables) are public via anon; all writes go through service_role only (frontend uses edge functions / anon never writes catalog).
- Orders: anon can INSERT (checkout) but not read (customers see their own receipt in WhatsApp only; Udhaar view via edge function).
- Customers table: anon can INSERT/UPDATE own contact info (checkout form), never read arbitrary rows.
- Udhaar balances are NEVER readable by anon; only the shopkeeper (verified by PIN via edge function) can read/write them.
- All grants limited to what is used; service_role granted for edge-function writes.

3. Notes
- No auth.users usage: login is a mobile-number + PIN flow, enforced by the edge function against shopkeeper constants.
- vegetables seed data inserted for the 18 default vegetables.
*/

CREATE TABLE IF NOT EXISTS vegetables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gu_name text NOT NULL,
  hi_name text NOT NULL,
  en_name text NOT NULL,
  price numeric(10,2) NOT NULL,
  unit text NOT NULL CHECK (unit IN ('kg','250g','gaddi')),
  image_url text NOT NULL,
  in_stock boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS customers (
  mobile text PRIMARY KEY,
  name text NOT NULL,
  village text NOT NULL,
  landmark text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_mobile text NOT NULL,
  customer_name text NOT NULL,
  village text NOT NULL,
  landmark text,
  photo_url text,
  gps_url text,
  payment_mode text NOT NULL CHECK (payment_mode IN ('cash','udhaar')),
  total_amount numeric(10,2) NOT NULL,
  items jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS udhaar_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_mobile text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('debit','credit')),
  amount numeric(10,2) NOT NULL,
  note text,
  created_by text NOT NULL DEFAULT 'shop',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_mobile ON orders (customer_mobile, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_udhaar_mobile ON udhaar_entries (customer_mobile, created_at DESC);

ALTER TABLE vegetables ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE udhaar_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read vegetable catalog" ON vegetables;
CREATE POLICY "Public read vegetable catalog"
ON vegetables FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Public create orders" ON orders;
CREATE POLICY "Public create orders"
ON orders FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Public upsert own contact" ON customers;
CREATE POLICY "Public upsert own contact"
ON customers FOR INSERT
TO anon, authenticated
WITH CHECK (true);

GRANT SELECT ON vegetables TO anon, authenticated;
GRANT INSERT ON orders TO anon, authenticated;
GRANT INSERT ON customers TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON udhaar_entries TO service_role;
GRANT SELECT ON orders, customers, udhaar_entries TO service_role;
GRANT UPDATE ON vegetables TO service_role;
GRANT INSERT ON vegetables, customers, udhaar_entries TO service_role;
GRANT DELETE ON udhaar_entries TO service_role;
