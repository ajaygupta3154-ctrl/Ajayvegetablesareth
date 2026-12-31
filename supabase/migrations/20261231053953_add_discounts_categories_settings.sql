/*
# Discounts, categories, and app settings

1. Tables modified
- `vegetables`:
  - `category` (text, default 'daily'): 'daily' | 'leafy' | 'fruits' — drives the new filter pills.
  - `original_price` (numeric, nullable): when set with a lower `price`, cards show a crossed-out original price and a discount badge.
  - `discount_tag` (text, nullable): badge text e.g. '10% OFF' / 'ખાસ ભાવ'.
2. New Tables
- `app_settings` (key text primary key, value text, updated_at): shop-level settings (admin PIN, PIN reset code) — read/written ONLY by the shop-api edge function via service_role; no anon grants, RLS enabled with no policies so the Data API cannot touch it.
3. Seed
- Categories for the 18 vegetables; 10% discount (original price + 'ખાસ ભાવ 10% OFF' tag) on Potato, Onion, Tomato.
- Default admin PIN ('7890') seeded into app_settings.
4. Security
- RLS enabled on app_settings, zero policies → inaccessible to anon/authenticated; edge function uses service_role which bypasses RLS.
- vegetables public-read policy unchanged; new columns ride along.
*/

ALTER TABLE vegetables ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'daily';
ALTER TABLE vegetables ADD COLUMN IF NOT EXISTS original_price numeric(10,2);
ALTER TABLE vegetables ADD COLUMN IF NOT EXISTS discount_tag text;

UPDATE vegetables SET category = 'leafy' WHERE en_name IN ('Coriander', 'Spinach');
UPDATE vegetables SET category = 'daily' WHERE category IS NULL OR category = '';

UPDATE vegetables SET original_price = 22, discount_tag = '10% OFF' WHERE en_name = 'Potato';
UPDATE vegetables SET original_price = 33, discount_tag = '10% OFF' WHERE en_name = 'Onion';
UPDATE vegetables SET original_price = 33, discount_tag = '10% OFF' WHERE en_name = 'Tomato';

CREATE TABLE IF NOT EXISTS app_settings (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

INSERT INTO app_settings (key, value) VALUES ('admin_pin', '7890')
ON CONFLICT (key) DO NOTHING;
