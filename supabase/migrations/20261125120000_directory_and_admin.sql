-- User directory & admin control tables with guaranteed unique 6-digit Profile IDs
CREATE TABLE IF NOT EXISTS public.directory_users (
  user_id TEXT PRIMARY KEY,
  profile_id CHAR(6) NOT NULL UNIQUE CHECK (profile_id ~ '^[0-9]{6}$'),
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL DEFAULT '',
  subject TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  is_admin BOOLEAN NOT NULL DEFAULT false,
  banned BOOLEAN NOT NULL DEFAULT false,
  ban_reason TEXT NOT NULL DEFAULT '',
  banned_at TIMESTAMPTZ,
  subscription JSONB NOT NULL DEFAULT '{"plan":"free","period":"month","startedAt":null,"expiresAt":null,"demo":true,"grantedByAdmin":false,"lifetime":false}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_audit_log (
  id TEXT PRIMARY KEY,
  at TIMESTAMPTZ NOT NULL DEFAULT now(),
  actor_email TEXT NOT NULL,
  target_profile_id CHAR(6) NOT NULL,
  target_email TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('grant_plan', 'revoke_plan', 'ban', 'unban')),
  detail TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_directory_users_email ON public.directory_users (lower(email));
CREATE INDEX IF NOT EXISTS idx_admin_audit_log_at ON public.admin_audit_log (at DESC);

GRANT SELECT ON public.directory_users TO authenticated;
GRANT ALL ON public.directory_users TO service_role;
GRANT ALL ON public.admin_audit_log TO service_role;

ALTER TABLE public.directory_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own directory status" ON public.directory_users;
CREATE POLICY "Users read own directory status"
  ON public.directory_users FOR SELECT
  TO authenticated
  USING (auth.uid()::text = user_id);
