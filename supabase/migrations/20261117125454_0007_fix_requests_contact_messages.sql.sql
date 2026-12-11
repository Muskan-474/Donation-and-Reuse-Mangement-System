/*
# Fix request insert policy, prevent duplicate requests, add contact messages

1. Purpose
   - Fix the broken donation_requests INSERT policy that compares d.donor_id = d.donor_id (always true).
   - Prevent a user from requesting the same donation more than once while a request is still active.
   - Add a contact_messages table for the Contact / Help form so submitted messages are stored.

2. donation_requests
   - requests_requester_insert rewritten so requester_id = auth.uid() AND the donation exists,
     is not their own, and has available quantity > 0.
   - New UNIQUE constraint (donation_id, requester_id) on rows where status is pending/accepted/completed,
     enforced via a partial unique index so declined/cancelled requests don't block a fresh request.

3. contact_messages (new table)
   - Stores submissions from the public Contact form.
   - Columns: id, name, email, subject, message, status, created_at.
   - Anyone (anon + authenticated) can INSERT a message.
   - Only admins can SELECT/UPDATE/DELETE messages.
   - RLS enabled, minimum grants.

4. Security
   - No changes to existing tables beyond the policy and index above.
   - contact_messages RLS: public insert, admin-only read/update/delete.
*/

DROP POLICY IF EXISTS "requests_requester_insert" ON public.donation_requests;
CREATE POLICY "requests_requester_insert" ON public.donation_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    requester_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.donations d
      WHERE d.id = donation_requests.donation_id
        AND d.donor_id IS DISTINCT FROM auth.uid()
        AND d.status = 'available'
        AND d.available_quantity >= donation_requests.requested_quantity
    )
  );

CREATE UNIQUE INDEX IF NOT EXISTS donation_requests_active_unique
  ON public.donation_requests (donation_id, requester_id)
  WHERE status IN ('pending', 'accepted', 'completed');

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  subject text NOT NULL,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','read','replied','closed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.contact_messages TO authenticated;
GRANT INSERT ON public.contact_messages TO anon;

DROP POLICY IF EXISTS "contact_messages_admin_read" ON public.contact_messages;
CREATE POLICY "contact_messages_admin_read" ON public.contact_messages
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "contact_messages_admin_update" ON public.contact_messages;
CREATE POLICY "contact_messages_admin_update" ON public.contact_messages
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "contact_messages_admin_delete" ON public.contact_messages;
CREATE POLICY "contact_messages_admin_delete" ON public.contact_messages
  FOR DELETE TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "contact_messages_public_insert" ON public.contact_messages;
CREATE POLICY "contact_messages_public_insert" ON public.contact_messages
  FOR INSERT TO anon, authenticated WITH CHECK (true);
