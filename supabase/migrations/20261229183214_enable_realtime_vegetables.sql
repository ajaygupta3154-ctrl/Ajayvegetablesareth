/*
# Enable live price updates on the vegetables table

1. Changes
- Adds `public.vegetables` to the `supabase_realtime` publication so every INSERT/UPDATE/DELETE on vegetable rows is broadcast to connected apps instantly.
2. Effect
- When the shopkeeper updates a price or stock toggle in the admin panel, every customer's phone currently open in the app refreshes the price/badge immediately (within a second or two), without reopening the app.
3. Security
- No policy changes; broadcast subscribers still go through the table's existing public-read RLS policy, so no private data is exposed.
*/

ALTER PUBLICATION supabase_realtime ADD TABLE public.vegetables;
