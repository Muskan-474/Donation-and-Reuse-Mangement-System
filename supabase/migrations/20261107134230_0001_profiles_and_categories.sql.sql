/*
# Create profiles and donation_categories tables

1. Purpose
   - Sets up the user profile table linked to Supabase Auth.
   - Sets up a self-referencing category tree for donation classification.
   - Introduces a SECURITY DEFINER helper `is_admin()` used by RLS policies
     to check the requesting user's role WITHOUT querying the protected
     `profiles` table (which previously caused "infinite recursion detected
     in policy for relation 'donations'").

2. New Tables
   - `profiles`
     - `id` (uuid, primary key, references auth.users) — one row per user
     - `full_name` (text)
     - `email` (text, unique)
     - `avatar_url` (text, nullable)
     - `city` (text, nullable)
     - `locality` (text, nullable)
     - `role` (text, default 'member') — 'member' or 'admin'
     - `created_at` (timestamptz, default now())
   - `donation_categories`
     - `id` (uuid, primary key)
     - `name` (text, not null)
     - `parent_category_id` (uuid, nullable, references donation_categories) — self-reference for subcategories
     - `slug` (text, unique)
     - `created_at` (timestamptz, default now())

3. Security
   - `is_admin()` SECURITY DEFINER function with a FIXED search_path.
     Reads the role from `profiles` using `SECURITY DEFINER` so caller
     policies do not query `profiles` directly and therefore do not
     recurse on `profiles`' own RLS policies.
   - RLS enabled on both tables.
   - profiles: each authenticated user can SELECT/UPDATE only their own row.
     INSERT is handled via a trigger (auto profile creation on signup) so
     direct INSERT by clients is denied (no anon/authenticated INSERT grant).
   - donation_categories: read-only for everyone (anon + authenticated);
     only admins can INSERT/UPDATE/DELETE (enforced via is_admin()).

4. Notes
   - A trigger `handle_new_user` creates a profiles row automatically when
     a new auth.users row is inserted, copying email and full_name from
     user metadata. This keeps profiles in sync with auth without granting
     clients INSERT on profiles.
*/

-- ---------- helper function: is_admin() ----------
-- SECURITY DEFINER so it runs with the function owner's privileges and
-- does NOT subject the profiles read to the caller's RLS policies.
-- Fixed search_path prevents schema-spoofing attacks.
CREATE OR REPLACE FUNCTION public.is_admin(check_uid uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = check_uid
      AND profiles.role = 'admin'
  );
END;
$$;

-- ---------- profiles ----------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  email text UNIQUE,
  avatar_url text,
  city text,
  locality text,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

GRANT SELECT, UPDATE ON public.profiles TO authenticated;

DROP POLICY IF EXISTS "select_own_profile" ON public.profiles;
CREATE POLICY "select_own_profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "update_own_profile" ON public.profiles;
CREATE POLICY "update_own_profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Auto-create a profile when a new auth user signs up.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ---------- donation_categories ----------
CREATE TABLE IF NOT EXISTS public.donation_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  parent_category_id uuid REFERENCES public.donation_categories(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.donation_categories ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.donation_categories TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.donation_categories TO authenticated;

DROP POLICY IF EXISTS "categories_public_read" ON public.donation_categories;
CREATE POLICY "categories_public_read"
  ON public.donation_categories FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "categories_admin_write" ON public.donation_categories;
CREATE POLICY "categories_admin_write"
  ON public.donation_categories FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "categories_admin_update" ON public.donation_categories;
CREATE POLICY "categories_admin_update"
  ON public.donation_categories FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "categories_admin_delete" ON public.donation_categories;
CREATE POLICY "categories_admin_delete"
  ON public.donation_categories FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Seed the seven top-level categories from the ShareHope spec.
INSERT INTO public.donation_categories (slug, name) VALUES
  ('education', 'Education & Learning'),
  ('clothing', 'Clothing & Accessories'),
  ('electronics', 'Electronics & Technology'),
  ('home-kitchen', 'Home & Kitchen'),
  ('children-babies', 'Children & Babies'),
  ('sports-fitness', 'Sports & Fitness'),
  ('other-items', 'Other Useful Items')
ON CONFLICT (slug) DO NOTHING;
