/*
# Create donation-images storage bucket and policies

1. Purpose
   - Public storage bucket `donation-images` for donation listing photos.
   - Authenticated users can upload images they own.
   - Public users can read (view) permitted public donation images.
   - Users can manage (update/delete) only objects in their own folder.

2. Storage
   - Bucket: donation-images (public = true, so reads do not require a signed URL).
   - Path convention: `<user_id>/<filename>` — enables ownership checks via
     (storage.foldername(name))[1] = auth.uid()::text.

3. Policies (storage.objects)
   - SELECT: public (anon, authenticated) — anyone can view donation images.
   - INSERT: authenticated, into their own folder only.
   - UPDATE: authenticated, only objects in their own folder.
   - DELETE: authenticated, only objects in their own folder.
   - File type and size validation is enforced client-side (max 5MB, JPG/PNG/WebP)
     and additionally via a helper note; Supabase Storage does not run MIME
     checks at INSERT by default, so the frontend validates before upload.

4. Notes
   - This migration operates on storage.objects, which is the standard
     Supabase table for bucket objects. Policies are scoped to the
     donation-images bucket via the `bucket_id = 'donation-images'` predicate.
*/

INSERT INTO storage.buckets (id, name, public)
VALUES ('donation-images', 'donation-images', true)
ON CONFLICT (id) DO NOTHING;

-- Public read for donation images
DROP POLICY IF EXISTS "donation_images_public_read" ON storage.objects;
CREATE POLICY "donation_images_public_read"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'donation-images');

-- Authenticated users can upload into their own folder
DROP POLICY IF EXISTS "donation_images_owner_insert" ON storage.objects;
CREATE POLICY "donation_images_owner_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'donation-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Owners can update their own uploads
DROP POLICY IF EXISTS "donation_images_owner_update" ON storage.objects;
CREATE POLICY "donation_images_owner_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'donation-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'donation-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Owners can delete their own uploads
DROP POLICY IF EXISTS "donation_images_owner_delete" ON storage.objects;
CREATE POLICY "donation_images_owner_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'donation-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
