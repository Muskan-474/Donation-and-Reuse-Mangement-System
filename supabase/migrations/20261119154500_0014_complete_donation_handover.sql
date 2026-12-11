CREATE OR REPLACE FUNCTION public.complete_donation_request(check_request_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  current_user_id uuid := auth.uid();
  request_donation_id uuid;
  request_requester_id uuid;
  request_quantity integer;
  request_status text;
  donation_donor_id uuid;
  donation_available_quantity integer;
  remaining_quantity integer;
BEGIN
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'You must be signed in to complete a donation request.'
      USING ERRCODE = '42501';
  END IF;

  SELECT r.donation_id, r.requester_id, r.requested_quantity, r.status,
         d.donor_id, d.available_quantity
    INTO request_donation_id, request_requester_id, request_quantity,
         request_status, donation_donor_id, donation_available_quantity
  FROM public.donation_requests AS r
  JOIN public.donations AS d ON d.id = r.donation_id
  WHERE r.id = check_request_id
  FOR UPDATE OF r, d;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'This request is not available for handover.'
      USING ERRCODE = 'P0002';
  END IF;

  IF donation_donor_id IS DISTINCT FROM current_user_id THEN
    RAISE EXCEPTION 'Only the donation owner can complete this request.'
      USING ERRCODE = '42501';
  END IF;

  IF request_status <> 'accepted' THEN
    RAISE EXCEPTION 'Only accepted requests can be marked as handed over.'
      USING ERRCODE = 'P0001';
  END IF;

  IF donation_available_quantity < request_quantity THEN
    RAISE EXCEPTION 'The donation does not have enough available quantity to complete this request.'
      USING ERRCODE = '23514';
  END IF;

  remaining_quantity := donation_available_quantity - request_quantity;

  UPDATE public.donations
  SET available_quantity = remaining_quantity,
      status = CASE WHEN remaining_quantity = 0 THEN 'completed' ELSE status END
  WHERE id = request_donation_id;

  UPDATE public.donation_requests
  SET status = 'completed',
      completed_at = now()
  WHERE id = check_request_id
    AND status = 'accepted';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'This request has already been completed or is no longer available.'
      USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.donation_history (
    donation_id,
    request_id,
    donor_id,
    requester_id,
    quantity,
    action
  )
  VALUES (
    request_donation_id,
    check_request_id,
    donation_donor_id,
    request_requester_id,
    request_quantity,
    'completed'
  );

  RETURN check_request_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.complete_donation_request(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_donation_request(uuid) TO authenticated;
