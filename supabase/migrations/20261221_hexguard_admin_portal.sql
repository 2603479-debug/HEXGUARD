-- =============================================================================
-- HEXGUARD Administration Portal - Non-Destructive Schema Migration
-- File: supabase/migrations/20261221_hexguard_admin_portal.sql
--
-- IMPORTANT:
--   - Review carefully before executing in your Supabase SQL Editor.
--   - This migration is strictly additive / non-destructive:
--       * Existing users, profiles, lawyers, cyber_reports, legal_notes,
--         appointments, and notifications are preserved.
--       * All ALTER TABLE operations use IF NOT EXISTS.
--       * All new tables use IF NOT EXISTS and enable Row Level Security.
--       * Do NOT run DROP TABLE or reset your database.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Security Helper Function: public.is_admin()
--    Reads immutable app_metadata.role from the verified JWT (never user_metadata).
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin',
    false
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- -----------------------------------------------------------------------------
-- 2. Extend public.profiles with account status & soft deletion fields
-- -----------------------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS account_status text NOT NULL DEFAULT 'active'
    CHECK (account_status IN ('active', 'suspended', 'blocked', 'soft_deleted')),
  ADD COLUMN IF NOT EXISTS suspended_reason text,
  ADD COLUMN IF NOT EXISTS suspended_at timestamptz,
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_profiles_account_status
  ON public.profiles (account_status);
CREATE INDEX IF NOT EXISTS idx_profiles_role
  ON public.profiles (role);

-- Prevent ordinary users from escalating their own role or unblocking themselves
CREATE OR REPLACE FUNCTION public.protect_profile_privileged_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Service role / SQL editor (auth.uid() IS NULL) and verified admins are permitted
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Unauthorized: role changes require administrator approval.';
    END IF;
    IF NEW.account_status IS DISTINCT FROM OLD.account_status THEN
      RAISE EXCEPTION 'Unauthorized: account status changes require administrator approval.';
    END IF;
    IF NEW.deleted_at IS DISTINCT FROM OLD.deleted_at THEN
      RAISE EXCEPTION 'Unauthorized: deletion state cannot be modified directly.';
    END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_privileged_fields ON public.profiles;
CREATE TRIGGER trg_protect_profile_privileged_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_privileged_fields();

-- -----------------------------------------------------------------------------
-- 3. Extend public.lawyers with status, documents, and admin notes
-- -----------------------------------------------------------------------------
ALTER TABLE public.lawyers
  ADD COLUMN IF NOT EXISTS account_status text NOT NULL DEFAULT 'active'
    CHECK (account_status IN ('active', 'suspended', 'deleted')),
  ADD COLUMN IF NOT EXISTS verification_docs_url text,
  ADD COLUMN IF NOT EXISTS admin_notes text,
  ADD COLUMN IF NOT EXISTS suspended_reason text,
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_lawyers_verification_status
  ON public.lawyers (verification_status);
CREATE INDEX IF NOT EXISTS idx_lawyers_account_status
  ON public.lawyers (account_status);

-- -----------------------------------------------------------------------------
-- 4. Extend public.cyber_reports with triage, flagging, archival, legal hold
-- -----------------------------------------------------------------------------
ALTER TABLE public.cyber_reports
  ADD COLUMN IF NOT EXISTS severity text NOT NULL DEFAULT 'medium'
    CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  ADD COLUMN IF NOT EXISTS priority text NOT NULL DEFAULT 'medium'
    CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  ADD COLUMN IF NOT EXISTS admin_notes text,
  ADD COLUMN IF NOT EXISTS is_flagged boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS flag_reason text,
  ADD COLUMN IF NOT EXISTS is_duplicate boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_archived boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS archived_at timestamptz,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS legal_hold boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS evidence_urls jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_cyber_reports_status
  ON public.cyber_reports (internal_status);
CREATE INDEX IF NOT EXISTS idx_cyber_reports_archived
  ON public.cyber_reports (is_archived);
CREATE INDEX IF NOT EXISTS idx_cyber_reports_flagged
  ON public.cyber_reports (is_flagged);

-- -----------------------------------------------------------------------------
-- 5. Formal Cases Table: public.admin_cases
--    Supports converting verified cyber_reports into structured investigations.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_number text UNIQUE,
  source_report_id uuid REFERENCES public.cyber_reports(id) ON DELETE SET NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  assigned_lawyer_id uuid REFERENCES public.lawyers(id) ON DELETE SET NULL,
  title text NOT NULL,
  category text NOT NULL,
  description text NOT NULL,
  platform text,
  incident_date timestamptz,
  priority text NOT NULL DEFAULT 'medium'
    CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'under_review', 'in_progress', 'resolved', 'rejected', 'closed')),
  confidential_notes text,
  evidence_urls jsonb NOT NULL DEFAULT '[]'::jsonb,
  legal_hold boolean NOT NULL DEFAULT false,
  is_archived boolean NOT NULL DEFAULT false,
  archived_at timestamptz,
  deleted_at timestamptz,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_cases_status ON public.admin_cases (status);
CREATE INDEX IF NOT EXISTS idx_admin_cases_priority ON public.admin_cases (priority);
CREATE INDEX IF NOT EXISTS idx_admin_cases_user_id ON public.admin_cases (user_id);
CREATE INDEX IF NOT EXISTS idx_admin_cases_lawyer_id ON public.admin_cases (assigned_lawyer_id);

-- -----------------------------------------------------------------------------
-- 6. Case Activity Timeline: public.case_activity_logs
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.case_activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid REFERENCES public.admin_cases(id) ON DELETE CASCADE,
  report_id uuid REFERENCES public.cyber_reports(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_role text NOT NULL DEFAULT 'admin',
  action text NOT NULL,
  previous_value jsonb,
  new_value jsonb,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_case_activity_case_id ON public.case_activity_logs (case_id);
CREATE INDEX IF NOT EXISTS idx_case_activity_report_id ON public.case_activity_logs (report_id);

-- -----------------------------------------------------------------------------
-- 7. Platform Announcements: public.announcements
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  message text NOT NULL,
  severity text NOT NULL DEFAULT 'info'
    CHECK (severity IN ('info', 'warning', 'critical', 'success')),
  target_role text NOT NULL DEFAULT 'all'
    CHECK (target_role IN ('all', 'client', 'lawyer')),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  is_archived boolean NOT NULL DEFAULT false,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_announcements_archived ON public.announcements (is_archived);
CREATE INDEX IF NOT EXISTS idx_announcements_target ON public.announcements (target_role);

-- -----------------------------------------------------------------------------
-- 8. Immutable Administrative Audit Logs: public.admin_audit_logs
--    Append-only! UPDATE and DELETE are blocked by trigger for everyone.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  admin_email text,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  previous_values jsonb,
  new_values jsonb,
  reason text,
  ip_address text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_admin_id ON public.admin_audit_logs (admin_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON public.admin_audit_logs (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.admin_audit_logs (created_at DESC);

CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Audit logs are immutable and cannot be modified or deleted.';
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_logs_immutable_update ON public.admin_audit_logs;
CREATE TRIGGER trg_audit_logs_immutable_update
  BEFORE UPDATE ON public.admin_audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_audit_log_mutation();

DROP TRIGGER IF EXISTS trg_audit_logs_immutable_delete ON public.admin_audit_logs;
CREATE TRIGGER trg_audit_logs_immutable_delete
  BEFORE DELETE ON public.admin_audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_audit_log_mutation();

-- -----------------------------------------------------------------------------
-- 9. Row Level Security (RLS) Policies
-- -----------------------------------------------------------------------------
ALTER TABLE public.admin_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- admin_cases: admins full access; complainants read own; assigned lawyers read assigned
DROP POLICY IF EXISTS "Admins manage all admin_cases" ON public.admin_cases;
CREATE POLICY "Admins manage all admin_cases"
  ON public.admin_cases
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Clients read own admin_cases" ON public.admin_cases;
CREATE POLICY "Clients read own admin_cases"
  ON public.admin_cases
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() AND deleted_at IS NULL);

DROP POLICY IF EXISTS "Lawyers read assigned admin_cases" ON public.admin_cases;
CREATE POLICY "Lawyers read assigned admin_cases"
  ON public.admin_cases
  FOR SELECT
  TO authenticated
  USING (
    deleted_at IS NULL
    AND assigned_lawyer_id IN (
      SELECT id FROM public.lawyers WHERE user_id = auth.uid()
    )
  );

-- case_activity_logs: admins can read and insert only (append-only)
DROP POLICY IF EXISTS "Admins read case_activity_logs" ON public.case_activity_logs;
CREATE POLICY "Admins read case_activity_logs"
  ON public.case_activity_logs
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins insert case_activity_logs" ON public.case_activity_logs;
CREATE POLICY "Admins insert case_activity_logs"
  ON public.case_activity_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

-- announcements: authenticated read active matching target; admins full access
DROP POLICY IF EXISTS "Admins manage announcements" ON public.announcements;
CREATE POLICY "Admins manage announcements"
  ON public.announcements
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Users read active announcements" ON public.announcements;
CREATE POLICY "Users read active announcements"
  ON public.announcements
  FOR SELECT
  TO authenticated
  USING (
    is_archived = false
    AND (expires_at IS NULL OR expires_at > now())
    AND (
      target_role = 'all'
      OR target_role = (
        SELECT p.role FROM public.profiles p WHERE p.id = auth.uid()
      )
    )
  );

-- admin_audit_logs: admins can SELECT and INSERT only (NO UPDATE, NO DELETE)
DROP POLICY IF EXISTS "Admins read audit logs" ON public.admin_audit_logs;
CREATE POLICY "Admins read audit logs"
  ON public.admin_audit_logs
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins insert audit logs" ON public.admin_audit_logs;
CREATE POLICY "Admins insert audit logs"
  ON public.admin_audit_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

-- Additional admin policies on existing tables (safe additive policies)
DROP POLICY IF EXISTS "Admins read all profiles" ON public.profiles;
CREATE POLICY "Admins read all profiles"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins update all profiles" ON public.profiles;
CREATE POLICY "Admins update all profiles"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins insert notifications" ON public.notifications;
CREATE POLICY "Admins insert notifications"
  ON public.notifications
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins read all notifications" ON public.notifications;
CREATE POLICY "Admins read all notifications"
  ON public.notifications
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins delete non-hold cyber_reports" ON public.cyber_reports;
CREATE POLICY "Admins delete non-hold cyber_reports"
  ON public.cyber_reports
  FOR DELETE
  TO authenticated
  USING (public.is_admin() AND COALESCE(legal_hold, false) = false);

DROP POLICY IF EXISTS "Admins update cyber_reports" ON public.cyber_reports;
CREATE POLICY "Admins update cyber_reports"
  ON public.cyber_reports
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
