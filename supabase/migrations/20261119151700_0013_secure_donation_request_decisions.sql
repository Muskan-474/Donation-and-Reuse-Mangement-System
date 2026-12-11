CREATE OR REPLACE FUNCTION public.is_donation_owner(check_donation_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.donations AS d
      WHERE d.id = check_donation_id
        AND d.donor_id = auth.uid()
    );
$$;

REVOKE EXECUTE ON FUNCTION public.is_donation_owner(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_donation_owner(uuid) TO authenticated;

DROP POLICY IF EXISTS "requests_participant_update" ON public.donation_requests;
DROP POLICY IF EXISTS "requests_requester_cancel" ON public.donation_requests;
DROP POLICY IF EXISTS "requests_donor_decide" ON public.donation_requests;

CREATE POLICY "requests_requester_cancel"
  ON public.donation_requests FOR UPDATE
  TO authenticated
  USING (requester_id = (SELECT auth.uid()) AND status = 'pending')
  WITH CHECK (requester_id = (SELECT auth.uid()) AND status = 'cancelled');

CREATE POLICY "requests_donor_decide"
  ON public.donation_requests FOR UPDATE
  TO authenticated
  USING (
    requester_id <> (SELECT auth.uid())
    AND status = 'pending'
    AND public.is_donation_owner(donation_id)
  )
  WITH CHECK (
    requester_id <> (SELECT auth.uid())
    AND status IN ('accepted', 'declined')
    AND public.is_donation_owner(donation_id)
  );

REVOKE INSERT, UPDATE ON public.donation_requests FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.donation_requests TO authenticated;
GRANT UPDATE (status) ON public.donation_requests TO authenticated;
