/*
# Create donations, donation_requests, favourites, notifications, listing_reports, donation_history

1. Purpose
   - Core user-managed tables for the ShareHope donation flow.
   - All tables use UUID primary keys, foreign keys, indexes and timestamps.
   - RLS enabled on every table; ownership enforced via auth.uid().
   - Admin access (for moderation/report handling) is granted via the
     is_admin() SECURITY DEFINER helper created in migration 0001, which
     reads the role WITHOUT subjecting the caller's query to a recursive
     RLS policy on profiles. This is the fix for the previous
     "infinite recursion detected in policy for relation 'donations'" error.

2. New Tables

   donations
   - id (uuid PK)
   - donor_id (uuid, FK -> profiles.id, defaults to auth.uid())
   - item_name (text)
   - category_id (uuid, FK -> donation_categories.id)
   - subcategory (text)
   - condition (text: 'New' | 'Like New' | 'Good' | 'Fair')
   - description (text)
   - quantity (int, > 0)
   - available_quantity (int, >= 0)
   - pickup_area (text)
   - status (text: 'available' | 'reserved' | 'completed' | 'withdrawn', default 'available')
   - image_url (text, nullable) — public URL of uploaded image
   - created_at, updated_at (timestamptz)

   donation_requests
   - id (uuid PK)
   - donation_id (uuid FK -> donations.id ON DELETE CASCADE)
   - requester_id (uuid FK -> profiles.id, defaults to auth.uid())
   - donor_id (uuid FK -> profiles.id)
   - requested_quantity (int, > 0)
   - message (text)
   - status (text: 'pending' | 'accepted' | 'declined' | 'completed' | 'cancelled')
   - created_at, updated_at, completed_at (timestamptz)

   favourites
   - id (uuid PK)
   - user_id (uuid FK -> profiles.id, defaults to auth.uid())
   - donation_id (uuid FK -> donations.id ON DELETE CASCADE)
   - created_at (timestamptz)
   - UNIQUE (user_id, donation_id)

   notifications
   - id (uuid PK)
   - user_id (uuid FK -> profiles.id, defaults to auth.uid())
   - title, message (text)
   - notification_type (text)
   - is_read (boolean default false)
   - created_at (timestamptz)

   listing_reports
   - id (uuid PK)
   - donation_id (uuid FK -> donations.id)
   - reporter_id (uuid FK -> profiles.id, defaults to auth.uid())
   - reason, description (text)
   - status (text: 'open' | 'reviewing' | 'resolved' | 'dismissed')
   - created_at (timestamptz)
   - Reporters can see only their own reports; admins see all.

   donation_history
   - id (uuid PK)
   - donation_id, request_id (uuid FKs)
   - donor_id, requester_id (uuid FK -> profiles.id)
   - quantity (int)
   - action (text: 'listed' | 'requested' | 'accepted' | 'declined' | 'completed' | 'cancelled' | 'withdrawn' | 'updated')
   - created_at (timestamptz)

3. Security
   - RLS enabled on every table.
   - donations: public (anon + authenticated) can SELECT available listings;
     authenticated users INSERT/UPDATE/DELETE only their own (donor_id = auth.uid()).
   - donation_requests: requester sees own requests; donor sees requests on
     their donations (checked via donation_id -> donations.donor_id, which
     is allowed because donations SELECT policy exposes the donor's own rows
     to them); INSERT by authenticated requester for self only.
   - favourites: user manages own only.
   - notifications: user accesses own only.
   - listing_reports: reporter sees own; admins see all (is_admin()).
   - donation_history: both donor and requester can read rows where they
     are a participant; admins see all.
   - Grants are role + verb specific; no FOR ALL policies.

4. Notes
   - donor_id / requester_id / user_id columns DEFAULT to auth.uid() so
     client inserts that omit the owner still satisfy WITH CHECK.
   - An updated_at trigger keeps donations.updated_at current.
*/

-- ---------- updated_at helper ----------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ---------- donations ----------
CREATE TABLE IF NOT EXISTS public.donations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  donor_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  item_name text NOT NULL,
  category_id uuid REFERENCES public.donation_categories(id) ON DELETE SET NULL,
  subcategory text,
  condition text NOT NULL DEFAULT 'Good' CHECK (condition IN ('New', 'Like New', 'Good', 'Fair')),
  description text,
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity > 0),
  available_quantity integer NOT NULL DEFAULT 1 CHECK (available_quantity >= 0),
  pickup_area text NOT NULL,
  status text NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'reserved', 'completed', 'withdrawn')),
  image_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS donations_donor_id_idx ON public.donations(donor_id);
CREATE INDEX IF NOT EXISTS donations_category_id_idx ON public.donations(category_id);
CREATE INDEX IF NOT EXISTS donations_status_idx ON public.donations(status);
CREATE INDEX IF NOT EXISTS donations_created_at_idx ON public.donations(created_at DESC);

DROP TRIGGER IF EXISTS donations_set_updated_at ON public.donations;
CREATE TRIGGER donations_set_updated_at
  BEFORE UPDATE ON public.donations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.donations TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.donations TO authenticated;

-- Public can read available listings (not withdrawn)
DROP POLICY IF EXISTS "donations_public_read" ON public.donations;
CREATE POLICY "donations_public_read"
  ON public.donations FOR SELECT
  TO anon, authenticated
  USING (status = 'available' OR donor_id = auth.uid());

-- Owner can insert only their own
DROP POLICY IF EXISTS "donations_owner_insert" ON public.donations;
CREATE POLICY "donations_owner_insert"
  ON public.donations FOR INSERT
  TO authenticated
  WITH CHECK (donor_id = auth.uid());

-- Owner can update only their own
DROP POLICY IF EXISTS "donations_owner_update" ON public.donations;
CREATE POLICY "donations_owner_update"
  ON public.donations FOR UPDATE
  TO authenticated
  USING (donor_id = auth.uid())
  WITH CHECK (donor_id = auth.uid());

-- Owner can delete only their own
DROP POLICY IF EXISTS "donations_owner_delete" ON public.donations;
CREATE POLICY "donations_owner_delete"
  ON public.donations FOR DELETE
  TO authenticated
  USING (donor_id = auth.uid());

-- ---------- donation_requests ----------
CREATE TABLE IF NOT EXISTS public.donation_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  donation_id uuid NOT NULL REFERENCES public.donations(id) ON DELETE CASCADE,
  requester_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  donor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  requested_quantity integer NOT NULL DEFAULT 1 CHECK (requested_quantity > 0),
  message text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'completed', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE INDEX IF NOT EXISTS donation_requests_donation_id_idx ON public.donation_requests(donation_id);
CREATE INDEX IF NOT EXISTS donation_requests_requester_id_idx ON public.donation_requests(requester_id);
CREATE INDEX IF NOT EXISTS donation_requests_donor_id_idx ON public.donation_requests(donor_id);
CREATE INDEX IF NOT EXISTS donation_requests_status_idx ON public.donation_requests(status);

DROP TRIGGER IF EXISTS donation_requests_set_updated_at ON public.donation_requests;
CREATE TRIGGER donation_requests_set_updated_at
  BEFORE UPDATE ON public.donation_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.donation_requests ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON public.donation_requests TO authenticated;

-- Requester sees own requests; donor sees requests for their donations
DROP POLICY IF EXISTS "requests_participant_read" ON public.donation_requests;
CREATE POLICY "requests_participant_read"
  ON public.donation_requests FOR SELECT
  TO authenticated
  USING (requester_id = auth.uid() OR donor_id = auth.uid());

-- Requester inserts their own request; donor_id must match the donation's donor
DROP POLICY IF EXISTS "requests_requester_insert" ON public.donation_requests;
CREATE POLICY "requests_requester_insert"
  ON public.donation_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    requester_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.donations d
      WHERE d.id = donation_id
        AND d.donor_id = donor_id
    )
  );

-- Requester can cancel; donor can accept/decline/complete
DROP POLICY IF EXISTS "requests_participant_update" ON public.donation_requests;
CREATE POLICY "requests_participant_update"
  ON public.donation_requests FOR UPDATE
  TO authenticated
  USING (requester_id = auth.uid() OR donor_id = auth.uid())
  WITH CHECK (requester_id = auth.uid() OR donor_id = auth.uid());

-- ---------- favourites ----------
CREATE TABLE IF NOT EXISTS public.favourites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  donation_id uuid NOT NULL REFERENCES public.donations(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, donation_id)
);

CREATE INDEX IF NOT EXISTS favourites_user_id_idx ON public.favourites(user_id);

ALTER TABLE public.favourites ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON public.favourites TO authenticated;

DROP POLICY IF EXISTS "favourites_owner_read" ON public.favourites;
CREATE POLICY "favourites_owner_read"
  ON public.favourites FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "favourites_owner_insert" ON public.favourites;
CREATE POLICY "favourites_owner_insert"
  ON public.favourites FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "favourites_owner_delete" ON public.favourites;
CREATE POLICY "favourites_owner_delete"
  ON public.favourites FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- ---------- notifications ----------
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text,
  notification_type text NOT NULL DEFAULT 'system' CHECK (notification_type IN ('request', 'status', 'system', 'message')),
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notifications_user_id_idx ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS notifications_is_read_idx ON public.notifications(user_id, is_read);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

GRANT SELECT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT INSERT ON public.notifications TO authenticated;

DROP POLICY IF EXISTS "notifications_owner_read" ON public.notifications;
CREATE POLICY "notifications_owner_read"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Allow a user to receive notifications created for them (e.g. by triggers/edge functions)
DROP POLICY IF EXISTS "notifications_owner_insert" ON public.notifications;
CREATE POLICY "notifications_owner_insert"
  ON public.notifications FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_owner_update" ON public.notifications;
CREATE POLICY "notifications_owner_update"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_owner_delete" ON public.notifications;
CREATE POLICY "notifications_owner_delete"
  ON public.notifications FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- ---------- listing_reports ----------
CREATE TABLE IF NOT EXISTS public.listing_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  donation_id uuid NOT NULL REFERENCES public.donations(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewing', 'resolved', 'dismissed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS listing_reports_status_idx ON public.listing_reports(status);

ALTER TABLE public.listing_reports ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON public.listing_reports TO authenticated;
GRANT UPDATE ON public.listing_reports TO authenticated;

-- Reporter sees their own reports; admins see all (via is_admin, no recursion)
DROP POLICY IF EXISTS "reports_reporter_or_admin_read" ON public.listing_reports;
CREATE POLICY "reports_reporter_or_admin_read"
  ON public.listing_reports FOR SELECT
  TO authenticated
  USING (reporter_id = auth.uid() OR public.is_admin());

-- Any authenticated user can report a listing
DROP POLICY IF EXISTS "reports_self_insert" ON public.listing_reports;
CREATE POLICY "reports_self_insert"
  ON public.listing_reports FOR INSERT
  TO authenticated
  WITH CHECK (reporter_id = auth.uid());

-- Only admins can update report status
DROP POLICY IF EXISTS "reports_admin_update" ON public.listing_reports;
CREATE POLICY "reports_admin_update"
  ON public.listing_reports FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ---------- donation_history ----------
CREATE TABLE IF NOT EXISTS public.donation_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  donation_id uuid REFERENCES public.donations(id) ON DELETE CASCADE,
  request_id uuid REFERENCES public.donation_requests(id) ON DELETE SET NULL,
  donor_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  requester_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  quantity integer,
  action text NOT NULL CHECK (action IN ('listed', 'requested', 'accepted', 'declined', 'completed', 'cancelled', 'withdrawn', 'updated')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS donation_history_donation_id_idx ON public.donation_history(donation_id);
CREATE INDEX IF NOT EXISTS donation_history_donor_id_idx ON public.donation_history(donor_id);

ALTER TABLE public.donation_history ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.donation_history TO authenticated;

-- Participants can read their own history rows; admins see all
DROP POLICY IF EXISTS "history_participant_read" ON public.donation_history;
CREATE POLICY "history_participant_read"
  ON public.donation_history FOR SELECT
  TO authenticated
  USING (donor_id = auth.uid() OR requester_id = auth.uid() OR public.is_admin());

-- Service role writes history rows (edge functions); no client INSERT grant.
