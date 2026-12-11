-- Let requesters and the actual donation owners read requests.
-- donation_requests.donor_id may be NULL; ownership is derived from donations.

DROP POLICY IF EXISTS "requests_participant_read" ON public.donation_requests;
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
