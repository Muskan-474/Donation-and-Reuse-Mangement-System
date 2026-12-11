-- Keep request visibility tied to the requester or the current donation owner.
-- Do not depend on donation_requests.donor_id, which is nullable.
ALTER TABLE public.donation_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "requests_participant_read" ON public.donation_requests;
CREATE POLICY "requests_participant_read"
  ON public.donation_requests FOR SELECT
  TO authenticated
  USING (
    requester_id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1
      FROM public.donations AS d
      WHERE d.id = donation_requests.donation_id
        AND d.donor_id = (SELECT auth.uid())
    )
  );
