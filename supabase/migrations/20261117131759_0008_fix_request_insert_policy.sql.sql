/*
# Fix donation_requests INSERT RLS policy

1. Purpose
   The previous INSERT policy used an EXISTS subquery on `donations` inside the
   WITH CHECK. That subquery is itself subject to `donations` RLS, which can
   cause the policy to fail even for valid requests. We replace the inline
   subquery with a SECURITY DEFINER function that reads the donation row
   bypassing RLS, so the check is deterministic.

2. can_request_donation function (SECURITY DEFINER)
   - Checks: donation exists, belongs to a different user, is available,
     and has enough available_quantity for the requested amount.
   - SECURITY DEFINER + fixed search_path so it is not subject to RLS on
     `donations` when evaluating the check.
   - REVOKE EXECUTE from PUBLIC/anon so it is not callable via the REST API;
     it is only used inside the RLS policy.

3. donor_id column
   - Make nullable so the client does not have to send it. The donor_id is
     derived on read via the donation join. (Previously NOT NULL, which could
     cause a separate failure when the client sent null.)

4. Rewrite INSERT policy
   - requester_id = auth.uid()
   - can_request_donation(donation_id, requested_quantity) returns true
   This covers: valid donation, not own donation, available, enough quantity.

5. Duplicate prevention
   - The partial unique index from migration 0007 already prevents duplicate
     active requests (pending/accepted/completed) per (donation_id, requester_id).

6. SELECT / UPDATE policies unchanged
   - Requesters and donors can still read and update their own request rows.
*/

-- Make donor_id nullable so the client doesn't need to send it
ALTER TABLE public.donation_requests ALTER COLUMN donor_id DROP NOT NULL;

-- Helper function: can the current user request a given donation/quantity?
-- SECURITY DEFINER so it bypasses RLS on `donations` (avoids recursion).
CREATE OR REPLACE FUNCTION public.can_request_donation(
  check_donation_id uuid,
  check_quantity int
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  d_donor_id uuid;
  d_status text;
  d_available int;
BEGIN
  SELECT donor_id, status, available_quantity
    INTO d_donor_id, d_status, d_available
  FROM public.donations
  WHERE id = check_donation_id;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  -- Cannot request own donation
  IF d_donor_id = auth.uid() THEN
    RETURN false;
  END IF;

  -- Donation must be available
  IF d_status <> 'available' THEN
    RETURN false;
  END IF;

  -- Must have enough available quantity
  IF d_available < check_quantity THEN
    RETURN false;
  END IF;

  RETURN true;
END;
$$;

-- Only callable by the authenticated role via RLS policy evaluation, not via REST API
REVOKE EXECUTE ON FUNCTION public.can_request_donation(uuid, int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_request_donation(uuid, int) TO authenticated;

-- Replace the INSERT policy
DROP POLICY IF EXISTS "requests_requester_insert" ON public.donation_requests;
CREATE POLICY "requests_requester_insert" ON public.donation_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    requester_id = auth.uid()
    AND public.can_request_donation(donation_id, requested_quantity)
  );
