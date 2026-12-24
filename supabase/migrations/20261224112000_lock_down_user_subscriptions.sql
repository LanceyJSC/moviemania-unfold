-- Users must not be able to give themselves Pro. Only the server (service_role, e.g. a payment
-- webhook) and the sign-up trigger may write subscriptions. Reading is unchanged.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.user_subscriptions FROM PUBLIC, anon, authenticated;
