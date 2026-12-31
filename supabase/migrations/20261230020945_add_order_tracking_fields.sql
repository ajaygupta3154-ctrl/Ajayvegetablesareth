/*
# Order tracking, delivery slots, and order status

1. Tables modified
- `orders`:
  - `status` (text, default 'confirmed'): live delivery progress — one of 'confirmed' | 'packing' | 'out_for_delivery' | 'delivered'.
  - `delivery_slot` (text, nullable): 'morning' or 'evening', chosen by the customer at checkout.
  - `order_code` (text, default random 6-char code): short shareable code so customers can track without logging in.
2. Indexes
- Unique index on `order_code` for code lookups; existing index already covers mobile lookups.
3. Security
- No policy changes: customers track orders through the shop-api edge function (service_role), which returns only status fields — anon still cannot read the orders table directly.
*/

ALTER TABLE orders ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'confirmed';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_slot text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS order_code text NOT NULL DEFAULT upper(substr(md5(random()::text), 1, 6));

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_code ON orders (order_code);
