-- Public share links for CVs. Token gate only — never expose by cv id alone.

CREATE TABLE IF NOT EXISTS public.cv_shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cv_id uuid NOT NULL UNIQUE REFERENCES public.cvs(id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE,
  is_enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz
);

CREATE INDEX IF NOT EXISTS cv_shares_token_idx ON public.cv_shares (token)
  WHERE is_enabled = true AND revoked_at IS NULL;

ALTER TABLE public.cv_shares ENABLE ROW LEVEL SECURITY;

-- Owners manage their own share rows (via is_cv_owner on the CV).
CREATE POLICY cv_shares_select_own ON public.cv_shares
  FOR SELECT TO authenticated
  USING (public.is_cv_owner(cv_id));

CREATE POLICY cv_shares_insert_own ON public.cv_shares
  FOR INSERT TO authenticated
  WITH CHECK (public.is_cv_owner(cv_id));

CREATE POLICY cv_shares_update_own ON public.cv_shares
  FOR UPDATE TO authenticated
  USING (public.is_cv_owner(cv_id))
  WITH CHECK (public.is_cv_owner(cv_id));

CREATE POLICY cv_shares_delete_own ON public.cv_shares
  FOR DELETE TO authenticated
  USING (public.is_cv_owner(cv_id));
