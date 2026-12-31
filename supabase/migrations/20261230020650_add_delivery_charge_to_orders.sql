/*
# Add delivery charge to orders

1. Tables modified
- `orders`: adds `delivery_charge` (numeric 10,2, default 0) to record the ₹10 fee (or 0 for free delivery) separately from item total.
2. Security
- No policy changes; the existing anon INSERT policy covers new columns automatically.
*/

ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_charge numeric(10,2) NOT NULL DEFAULT 0;
