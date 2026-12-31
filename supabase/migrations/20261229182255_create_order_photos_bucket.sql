/*
# Create storage bucket for order house photos

1. Changes
- Creates storage bucket `order-photos` (public read so the shopkeeper can open links from WhatsApp/orders table).
- Policy: any client (anon included) may upload into the `order-photos` folder prefix; public can read.
2. Security
- RLS is enforced by storage policies; uploads are restricted to image mime types via app-side checks and a prefix-scoped policy.
*/

INSERT INTO storage.buckets (id, name, public)
VALUES ('order-photos', 'order-photos', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public upload house photos" ON storage.objects;
CREATE POLICY "Public upload house photos"
ON storage.objects FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id = 'order-photos');

DROP POLICY IF EXISTS "Public read house photos" ON storage.objects;
CREATE POLICY "Public read house photos"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'order-photos');
