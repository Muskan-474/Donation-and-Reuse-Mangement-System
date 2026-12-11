ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS donation_id uuid REFERENCES public.donations(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS request_id uuid REFERENCES public.donation_requests(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS notifications_user_created_at_idx
  ON public.notifications (user_id, created_at DESC);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

REVOKE INSERT, UPDATE ON public.notifications FROM PUBLIC, anon, authenticated;
GRANT SELECT, DELETE ON public.notifications TO authenticated;
GRANT UPDATE (is_read) ON public.notifications TO authenticated;

DROP POLICY IF EXISTS "notifications_owner_insert" ON public.notifications;

CREATE OR REPLACE FUNCTION public.notify_donation_request_participants()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  linked_donor_id uuid;
BEGIN
  SELECT d.donor_id
    INTO linked_donor_id
  FROM public.donations AS d
  WHERE d.id = NEW.donation_id;

  IF NOT FOUND OR linked_donor_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF linked_donor_id IS DISTINCT FROM NEW.requester_id THEN
      INSERT INTO public.notifications (
        user_id, title, message, notification_type, donation_id, request_id
      )
      VALUES (
        linked_donor_id,
        'New donation request',
        'Someone submitted a request for one of your donations.',
        'request',
        NEW.donation_id,
        NEW.id
      );
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.status IS NOT DISTINCT FROM OLD.status THEN
    RETURN NEW;
  END IF;

  IF NEW.status = 'accepted' THEN
    INSERT INTO public.notifications (
      user_id, title, message, notification_type, donation_id, request_id
    )
    VALUES (
      NEW.requester_id,
      'Request accepted',
      'Your donation request has been accepted.',
      'request',
      NEW.donation_id,
      NEW.id
    );
  ELSIF NEW.status = 'declined' THEN
    INSERT INTO public.notifications (
      user_id, title, message, notification_type, donation_id, request_id
    )
    VALUES (
      NEW.requester_id,
      'Request declined',
      'Your donation request has been declined.',
      'request',
      NEW.donation_id,
      NEW.id
    );
  ELSIF NEW.status = 'completed' THEN
    INSERT INTO public.notifications (
      user_id, title, message, notification_type, donation_id, request_id
    )
    VALUES
      (
        linked_donor_id,
        'Handover completed',
        'A donation request for one of your donations has been marked as handed over.',
        'request',
        NEW.donation_id,
        NEW.id
      ),
      (
        NEW.requester_id,
        'Handover completed',
        'Your donation handover has been marked as completed.',
        'request',
        NEW.donation_id,
        NEW.id
      );
  ELSIF NEW.status = 'cancelled' THEN
    INSERT INTO public.notifications (
      user_id, title, message, notification_type, donation_id, request_id
    )
    VALUES (
      linked_donor_id,
      'Request cancelled',
      'A request for one of your donations was cancelled.',
      'request',
      NEW.donation_id,
      NEW.id
    );
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.notify_donation_request_participants() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS donation_request_notifications_insert ON public.donation_requests;
CREATE TRIGGER donation_request_notifications_insert
  AFTER INSERT ON public.donation_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_donation_request_participants();

DROP TRIGGER IF EXISTS donation_request_notifications_status ON public.donation_requests;
CREATE TRIGGER donation_request_notifications_status
  AFTER UPDATE OF status ON public.donation_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_donation_request_participants();
