# Project memory

## Product intent & audience

- Vegetable Shop Feri: mobile-first PWA for Ajay Vegetables Areth, a local vegetable stall.
- Two audiences: customers (browse, order, track) and the shopkeeper/admin (manage prices, stock, orders, offers).
- Core flows: fast ordering (incl. voice input), WhatsApp checkout, Udhaar (credit) tracking, delivery charge logic, delivery-slot selection, bulk/shaadi orders, live order tracking.
- Bilingual support (Gujarati + Hindi/English); status labels in Gujarati (e.g., "ઉપલબ્ધ" available / "ખતમ" sold out).
- Single-admin device assumption; biometric unlock treated as device-level convenience, not full WebAuthn.

## Brand personality & voice

- Friendly, local-market feel; fast and practical for daily shoppers.
- Gujarati used for status badges, delivery nudges, slot labels (સવારે / સાંજે), offer banner slides.
- Green theme is the brand base; bulk-order section uses amber-gold highlight; discount badges red/orange.

## Visual design & UX direction

- Vite + React, Tailwind classes, lucide-react icons; `@/` path alias (per `.bolt/prompt`).
- Offer banner: auto-sliding carousel (3s, swipeable, dot indicators) under header; slides for free delivery, combo discount, bulk wholesale.
- Discount badges on potatoes/onions/tomatoes: "10% OFF" with struck-through old price.
- Search bar supports Gujarati/Hindi/English names; filter pills: All, Daily veggies, Leafy veggies, Fruits.
- Sold-out items show "ખતમ" badge, not hidden.
- Delivery UX: green "ફ્રી ડિલીવરી" banner at/above threshold; below it a Gujarati nudge ("₹XX વધુ ખરીદો — ફ્રી ડિલીવરી મળશે"). Rule surfaced in cart, checkout, sticky bottom bar, WhatsApp receipt (items → delivery line → total).
- Home screen delivery-timing banner: two cards (Morning 7–11 AM, Evening 4–8 PM).
- Checkout: required slot picker, name, mobile, village dropdown; villages list ends with "અન્ય ગામ" revealing a custom-village text input.
- Tracker: 4-step progress bar (Order Confirmed → Packing Vegetables → Out for Delivery to [Village] → Delivered) with pulsing current stage; Out-for-Delivery state adds animated route bar (store → truck → home), 15–20 min ETA, Google Maps live-route link, call-delivery-boy button.
- Live GPS button attaches a Google Maps link to the WhatsApp order.
- Admin entry via footer link; scrollable admin tabs: Prices (incl. discount price + badge editing), Orders, Offer Banner Editor, Village Manager, Udhaar Khata, Add Vegetable, Settings.

## Decisions, constraints & rationale

- **Delivery rule:** ≥ ₹100 free; below ₹100 a ₹10 charge. Values live in shared constants — never hardcode in components.
- `delivery_charge` on orders; orders also store slot, name, mobile, village.
- Supabase backs catalog/orders with realtime broadcasting (admin edits propagate within seconds). Env holds Supabase URL + anon key, auto-configured — keys kept out of chats/memory.
- Customers see live prices read-only; only admin modifies data.
- Admin auth: PIN-based login with optional biometric (device convenience unlock on single-admin device), "Forgot PIN?" via WhatsApp reset code, and Change PIN in Settings. PINs/codes stored securely, never in app code or memory (remove any plaintext PINs from memory).
- WhatsApp orders (regular + bulk) formatted and sent to shopkeeper's number from shared config, not hardcoded.
- Bulk order form: name, mobile, event date, event type (Marriage/Party/Bhajan/Other), village/address ("Other Village" option), approx. guests, large text box for kg/mann requirements.
- Orders get auto-generated short IDs; tracking via mobile number or Order ID.
- Villages deliverable list is admin-editable via Village Manager.

## Open questions & assumptions

- Single admin assumed; multi-admin roles unresolved.
- Udhaar Khata tab exists; backend data model wiring unconfirmed.
- Offline behavior (PWA caching vs. live prices) unspecified.
- Delivery timings, thresholds, and villages fixed by constants; admin-editable configuration may be needed later.
- Tracker lookup by same mobile number — multiple orders per number not yet defined.
- Discount pricing (10% OFF items): whether admin-set discounts feed into delivery-threshold math not yet verified.