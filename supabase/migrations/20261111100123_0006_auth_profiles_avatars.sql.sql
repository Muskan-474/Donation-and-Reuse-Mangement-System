/*
# Auth profile privacy, admin check fix and avatar storage

1. Purpose
   - Stop signed-in users from changing their own role or reading other users' emails.
   - Let the owner edit only their display name, city, locality and avatar.
   - Restore the admin check that row level security policies depend on.
   - Add a profile picture bucket and tighten file limits on donation photos.

2. Profiles table
   - anon and authenticated can read only: id, full_name, avatar_url, city, locality, created_at.
   - email and role are not readable through the API.
   - authenticated can update only: full_name, city, locality, avatar_url.
   - Policy profiles_public_read lets anyone read those safe columns for donor names.
   - Policy select_own_profile is removed because profiles_public_read covers it.

3. Functions
   - is_admin(uuid) returns true only when the caller asks about their own account and is an admin.
   - EXECUTE is granted to authenticated so policies that call it work for signed-in users.

4. Storage
   - New public bucket avatars: JPEG, PNG or WebP only, maximum 2 MB.
   - Users can write only inside their own folder in avatars.
   - donation-images now limits uploads to JPEG, PNG or WebP, maximum 5 MB.

5. Notes
   - Existing rows and data are not changed.
*/

REVOKE SELECT, UPDATE ON public.profiles FROM anon, authenticated;
GRANT SELECT (id, full_name, avatar_url, city, locality, created_at) ON public.profiles TO anon, authenticated;
GRANT UPDATE (full_name, city, locality, avatar_url) ON public.profiles TO authenticated;

DROP POLICY IF EXISTS "select_own_profile" ON public.profiles;
DROP POLICY IF EXISTS "profiles_public_read" ON public.profiles;
CREATE POLICY "profiles_public_read" ON public.profiles FOR SELECT
  TO anon, authenticated USING (true);

CREATE OR REPLACE FUNCTION public.is_admin(check_uid uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF check_uid IS NULL OR check_uid IS DISTINCT FROM auth.uid() THEN
    RETURN false;
  END IF;
  RETURN EXISTS (SELECT 1 FROM public.profiles WHERE id = check_uid AND role = 'admin');
END;
$$;

REVOKE EXECUTE ON FUNCTION public.is_admin(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('avatars', 'avatars', true, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

UPDATE storage.buckets
SET file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']
WHERE id = 'donation-images';

DROP POLICY IF EXISTS "avatars_public_read" ON storage.objects;
CREATE POLICY "avatars_public_read" ON storage.objects FOR SELECT
  TO anon, authenticated USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "avatars_owner_insert" ON storage.objects;
CREATE POLICY "avatars_owner_insert" ON storage.objects FOR INSERT
  TO authenticated WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "avatars_owner_update" ON storage.objects;
CREATE POLICY "avatars_owner_update" ON storage.objects FOR UPDATE
  TO authenticated USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "avatars_owner_delete" ON storage.objects;
CREATE POLICY "avatars_owner_delete" ON storage.objects FOR DELETE
  TO authenticated USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
