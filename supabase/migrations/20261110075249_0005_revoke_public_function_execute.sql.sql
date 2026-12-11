/*
# Revoke public execute on SECURITY DEFINER helper functions

1. Purpose
   - Hardening: the database advisor warned that is_admin(), handle_new_user(),
     and set_updated_at() were callable by anon/authenticated via the REST RPC
     endpoint. These are internal helpers, not public RPCs.
   - Revoke EXECUTE from PUBLIC, anon, and authenticated.
   - Only the service role (used by triggers / edge functions / migrations)
     retains execution rights.

2. Security
   - No data lost; only function privileges change.
   - is_admin() is still usable inside RLS policies (policies run as the
     table owner / service role context, not as the calling anon user).
   - handle_new_user() still fires via the auth.users trigger.
   - set_updated_at() still fires via BEFORE UPDATE triggers.

3. Notes
   - EXECUTE is the only privilege that applies to functions.
*/

REVOKE EXECUTE ON FUNCTION public.is_admin(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
