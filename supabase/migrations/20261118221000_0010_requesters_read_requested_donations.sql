CREATE OR REPLACE FUNCTION public.is_donation_requester(check_donation_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.donation_requests AS r
      WHERE r.donation_id = check_donation_id
        AND r.requester_id = auth.uid()
    );
$$;

REVOKE EXECUTE ON FUNCTION public.is_donation_requester(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_donation_requester(uuid) TO authenticated;

DROP POLICY IF EXISTS "donations_requester_read" ON public.donations;
CREATE POLICY "donations_requester_read"
  ON public.donations FOR SELECT
  TO authenticated
  USING (public.is_donation_requester(id));
