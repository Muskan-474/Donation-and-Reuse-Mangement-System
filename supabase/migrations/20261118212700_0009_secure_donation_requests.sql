-- Secure request creation, visibility, and status changes.

ALTER TABLE public.donation_requests ALTER COLUMN donor_id DROP NOT NULL;
ALTER TABLE public.donation_requests ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.can_request_donation(
  check_donation_id uuid,
  check_quantity integer
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  donation_donor_id uuid;
  donation_status text;
  donation_available_quantity integer;
BEGIN
  IF auth.uid() IS NULL OR check_quantity IS NULL OR check_quantity <= 0 THEN
    RETURN false;
  END IF;

  SELECT d.donor_id, d.status, d.available_quantity
    INTO donation_donor_id, donation_status, donation_available_quantity
  FROM public.donations AS d
  WHERE d.id = check_donation_id;

  RETURN FOUND
    AND donation_donor_id IS DISTINCT FROM auth.uid()
    AND donation_status = 'available'
    AND check_quantity <= donation_available_quantity;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.can_request_donation(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_request_donation(uuid, integer) TO authenticated;

DROP POLICY IF EXISTS "requests_participant_read" ON public.donation_requests;
DROP POLICY IF EXISTS "requests_requester_insert" ON public.donation_requests;
DROP POLICY IF EXISTS "requests_participant_update" ON public.donation_requests;
DROP POLICY IF EXISTS "requests_requester_cancel" ON public.donation_requests;
DROP POLICY IF EXISTS "requests_donor_decide" ON public.donation_requests;

CREATE POLICY "requests_participant_read"
  ON public.donation_requests FOR SELECT
  TO authenticated
  USING (
    requester_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.donations AS d
      WHERE d.id = donation_requests.donation_id
        AND d.donor_id = auth.uid()
    )
  );

CREATE POLICY "requests_requester_insert"
  ON public.donation_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    requester_id = auth.uid()
    AND donor_id IS NULL
    AND status = 'pending'
    AND public.can_request_donation(donation_id, requested_quantity)
  );

CREATE POLICY "requests_requester_cancel"
  ON public.donation_requests FOR UPDATE
  TO authenticated
  USING (requester_id = auth.uid() AND status = 'pending')
  WITH CHECK (requester_id = auth.uid() AND status = 'cancelled');

CREATE POLICY "requests_donor_decide"
  ON public.donation_requests FOR UPDATE
  TO authenticated
  USING (
    requester_id <> auth.uid()
    AND status = 'pending'
    AND EXISTS (
      SELECT 1
      FROM public.donations AS d
      WHERE d.id = donation_requests.donation_id
        AND d.donor_id = auth.uid()
    )
  )
  WITH CHECK (
    requester_id <> auth.uid()
    AND status IN ('accepted', 'declined')
    AND EXISTS (
      SELECT 1
      FROM public.donations AS d
      WHERE d.id = donation_requests.donation_id
        AND d.donor_id = auth.uid()
    )
  );

REVOKE INSERT, UPDATE ON public.donation_requests FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.donation_requests TO authenticated;
GRANT UPDATE (status) ON public.donation_requests TO authenticated;

DROP INDEX IF EXISTS public.donation_requests_active_unique;
CREATE UNIQUE INDEX donation_requests_active_unique
  ON public.donation_requests (donation_id, requester_id)
  WHERE status IN ('pending', 'accepted');
