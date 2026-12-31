# Project memory

## Product intent & audience

- Vegetable Shop Feri: mobile-first PWA for Ajay Vegetables Areth, a local vegetable stall.
- Two audiences: customers (browse, order, track) and the shopkeeper/admin (manage prices, stock, and order status).
- Core flows: fast ordering, WhatsApp checkout, Udhaar (credit) tracking, delivery charge logic, delivery-slot selection, bulk/shaadi orders, live order tracking.
- Bilingual support (Gujarati + Hindi/English); status labels appear in Gujarati (e.g., "ઉપલબ્ધ" available / "ખતમ" sold out).
- Voice ordering is a key input method for customers.

## Brand personality & voice

- Friendly, local-market feel; fast and practical for daily shoppers.
- Customer-facing copy is bilingual; Gujarati used for status badges, delivery nudges, and slot labels (સવારે / સાંજે).
- Green theme is the established brand base; bulk-order section uses a distinct amber-gold highlight for prominence.

## Visual design & UX direction

- Built with Vite + React, Tailwind classes, lucide-react icons; `@/` path alias for imports (per `.bolt/prompt`).
- PWA: must work well on phones; live-updating UI without manual refresh.
- Sold-out items show a "ખતમ" badge rather than being hidden.
- Delivery UX pattern: green "ફ્રી ડિલીવરી" banner at/above the free-delivery threshold; below it, a gentle Gujarati nudge ("₹XX વધુ ખરીદો — ફ્રી ડિલીવરી મળશે").
- Delivery rule surfaced consistently across cart, checkout summary, sticky bottom bar, and WhatsApp receipt (items → delivery line → final total).
- Home screen has a delivery-timing banner with two cards (Morning 7–11 AM, Evening 4–8 PM).
- Checkout form: required delivery slot picker (Morning/Evening), customer name, mobile number, village dropdown (Areth, Fali, Chandanpur, Zaranpara, Naren, Kharoli, Gavachi).
- Order tracker: 4-step visual progress bar (Order Confirmed → Packing Vegetables → Out for Delivery to [Village] → Delivered), green-themed steps.
- Admin entry via small lock icon in the footer; one-tap status updates in order list.

## Decisions, constraints & rationale

- **Delivery rule:** orders ≥ ₹100 get free delivery; below ₹100 a ₹10 charge applies. Implemented via shared constants wired into cart, checkout, bottom bar, saved orders, and WhatsApp receipt.
- `delivery_charge` column exists on orders table; orders also store delivery slot and customer details (name, mobile, village).
- Supabase backs the catalog and orders; realtime broadcasting so admin edits and status changes propagate to customers within seconds.
- Customers see live prices read-only; only admin can modify data.
- Admin panels (price/stock and order management) require PIN auth; credentials are stored securely, never in app code or memory.
- All WhatsApp orders (regular and bulk) are formatted and sent to the shopkeeper's WhatsApp number stored in shared config (not hardcoded in multiple components).
- Bulk order form fields: name, mobile, event date, event type (Marriage/Party/Bhajan), village/address, approx. guests, large text box for requirements in kg/mann.
- Orders get auto-generated short Order IDs; customers can track via mobile number or Order ID.

## Open questions & assumptions

- Single admin (shopkeeper) account assumed; multi-admin roles not yet addressed.
- Udhaar tracking data model/backend wiring not yet confirmed.
- Offline behavior (PWA caching vs. live prices) unspecified.
- Whether the ₹100/₹10 delivery thresholds may change later — they should stay in shared constants, not hardcoded in components.
- Delivery timings and village list are currently fixed; may need admin-editable configuration later.
- Tracker relies on the same mobile number for lookup — behavior for multiple orders from one number not yet defined.