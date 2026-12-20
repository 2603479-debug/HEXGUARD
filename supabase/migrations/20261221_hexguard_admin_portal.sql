BEGIN;

-- ==========================================================
-- HEXGUARD ADMINISTRATION PORTAL
-- Migration validation draft
-- ==========================================================

-- Prevent accidental execution over an existing admin schema.

DO $$
BEGIN
    IF to_regclass('public.admin_cases') IS NOT NULL
    OR to_regclass('public.case_activity_logs') IS NOT NULL
    OR to_regclass('public.admin_audit_logs') IS NOT NULL
    OR to_regclass('public.announcements') IS NOT NULL THEN
        RAISE EXCEPTION
            'Admin tables already exist. Review the existing schema first.';
    END IF;
END;
$$;

-- ==========================================================
-- 1. EXTEND PROFILES
-- ==========================================================

ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS email text,
ADD COLUMN IF NOT EXISTS phone text,
ADD COLUMN IF NOT EXISTS account_status text
    NOT NULL DEFAULT 'active'
    CHECK (
        account_status IN (
            'active',
            'suspended',
            'blocked',
            'soft_deleted'
        )
    ),
ADD COLUMN IF NOT EXISTS suspended_reason text,
ADD COLUMN IF NOT EXISTS suspended_at timestamptz,
ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_profiles_account_status
ON public.profiles(account_status);

CREATE INDEX IF NOT EXISTS idx_profiles_role
ON public.profiles(role);

-- ==========================================================
-- 2. EXTEND LAWYERS
-- ==========================================================

ALTER TABLE public.lawyers
ADD COLUMN IF NOT EXISTS account_status text
    NOT NULL DEFAULT 'active'
    CHECK (
        account_status IN (
            'active',
            'suspended',
            'deleted'
        )
    ),
ADD COLUMN IF NOT EXISTS verification_docs_url text,
ADD COLUMN IF NOT EXISTS admin_notes text,
ADD COLUMN IF NOT EXISTS suspended_reason text,
ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_lawyers_verification_status
ON public.lawyers(verification_status);

CREATE INDEX IF NOT EXISTS idx_lawyers_account_status
ON public.lawyers(account_status);

-- ==========================================================
-- 3. EXTEND CYBER REPORTS
-- ==========================================================

ALTER TABLE public.cyber_reports
ADD COLUMN IF NOT EXISTS severity text
    NOT NULL DEFAULT 'medium'
    CHECK (
        severity IN ('low', 'medium', 'high', 'critical')
    ),
ADD COLUMN IF NOT EXISTS priority text
    NOT NULL DEFAULT 'medium'
    CHECK (
        priority IN ('low', 'medium', 'high', 'critical')
    ),
ADD COLUMN IF NOT EXISTS admin_notes text,
ADD COLUMN IF NOT EXISTS is_flagged boolean
    NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS flag_reason text,
ADD COLUMN IF NOT EXISTS is_duplicate boolean
    NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS is_archived boolean
    NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS archived_at timestamptz,
ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
ADD COLUMN IF NOT EXISTS reviewed_by uuid
    REFERENCES auth.users(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS legal_hold boolean
    NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS evidence_urls jsonb
    NOT NULL DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_cyber_reports_status
ON public.cyber_reports(internal_status);

CREATE INDEX IF NOT EXISTS idx_cyber_reports_archived
ON public.cyber_reports(is_archived);

CREATE INDEX IF NOT EXISTS idx_cyber_reports_flagged
ON public.cyber_reports(is_flagged);

-- ==========================================================
-- 4. CREATE ADMIN CASES
-- ==========================================================

CREATE TABLE public.admin_cases (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    case_number text UNIQUE,

    source_report_id uuid
        REFERENCES public.cyber_reports(id)
        ON DELETE RESTRICT,

    user_id uuid
        REFERENCES auth.users(id)
        ON DELETE SET NULL,

    assigned_lawyer_id uuid
        REFERENCES public.lawyers(id)
        ON DELETE SET NULL,

    title text NOT NULL,

    category text NOT NULL,

    description text NOT NULL,

    platform text,

    incident_date timestamptz,

    priority text NOT NULL DEFAULT 'medium'
        CHECK (
            priority IN ('low', 'medium', 'high', 'critical')
        ),

    status text NOT NULL DEFAULT 'pending'
        CHECK (
            status IN (
                'pending',
                'under_review',
                'in_progress',
                'resolved',
                'rejected',
                'closed'
            )
        ),

    confidential_notes text,

    evidence_urls jsonb NOT NULL DEFAULT '[]'::jsonb,

    legal_hold boolean NOT NULL DEFAULT false,

    is_archived boolean NOT NULL DEFAULT false,

    archived_at timestamptz,

    deleted_at timestamptz,

    created_by uuid
        REFERENCES auth.users(id)
        ON DELETE SET NULL,

    created_at timestamptz NOT NULL DEFAULT now(),

    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_admin_cases_status
ON public.admin_cases(status);

CREATE INDEX idx_admin_cases_priority
ON public.admin_cases(priority);

CREATE INDEX idx_admin_cases_user_id
ON public.admin_cases(user_id);

CREATE INDEX idx_admin_cases_lawyer_id
ON public.admin_cases(assigned_lawyer_id);

-- ==========================================================
-- 5. CREATE CASE ACTIVITY LOGS
-- ==========================================================

CREATE TABLE public.case_activity_logs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    case_id uuid
        REFERENCES public.admin_cases(id)
        ON DELETE RESTRICT,

    report_id uuid
        REFERENCES public.cyber_reports(id)
        ON DELETE RESTRICT,

    actor_id uuid,

    actor_role text NOT NULL DEFAULT 'admin',

    action text NOT NULL,

    previous_value jsonb,

    new_value jsonb,

    note text,

    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_case_activity_case_id
ON public.case_activity_logs(case_id);

CREATE INDEX idx_case_activity_report_id
ON public.case_activity_logs(report_id);

-- ==========================================================
-- 6. CREATE ANNOUNCEMENTS
-- ==========================================================

CREATE TABLE public.announcements (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    title text NOT NULL,

    message text NOT NULL,

    severity text NOT NULL DEFAULT 'info'
        CHECK (
            severity IN ('info', 'warning', 'critical', 'success')
        ),

    target_role text NOT NULL DEFAULT 'all'
        CHECK (
            target_role IN ('all', 'client', 'lawyer')
        ),

    created_by uuid
        REFERENCES auth.users(id)
        ON DELETE SET NULL,

    is_archived boolean NOT NULL DEFAULT false,

    expires_at timestamptz,

    created_at timestamptz NOT NULL DEFAULT now(),

    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_announcements_archived
ON public.announcements(is_archived);

CREATE INDEX idx_announcements_target
ON public.announcements(target_role);

-- ==========================================================
-- 7. CREATE ADMIN AUDIT LOGS
-- ==========================================================

CREATE TABLE public.admin_audit_logs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    admin_id uuid,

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

CREATE INDEX idx_audit_logs_admin_id
ON public.admin_audit_logs(admin_id);

CREATE INDEX idx_audit_logs_entity
ON public.admin_audit_logs(entity_type, entity_id);

CREATE INDEX idx_audit_logs_created_at
ON public.admin_audit_logs(created_at DESC);

-- ==========================================================
-- 8. ADMIN AUTHORIZATION FUNCTION
-- ==========================================================

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT
        COALESCE(
            (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin',
            false
        )
        AND EXISTS (
            SELECT 1
            FROM public.profiles p
            WHERE p.id = auth.uid()
            AND p.role = 'admin'
            AND p.account_status = 'active'
            AND p.deleted_at IS NULL
        );
$$;

REVOKE ALL ON FUNCTION public.is_admin()
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.is_admin()
TO authenticated;

-- ==========================================================
-- 9. ENABLE ROW LEVEL SECURITY
-- ==========================================================

ALTER TABLE public.admin_cases
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.case_activity_logs
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.announcements
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.admin_audit_logs
ENABLE ROW LEVEL SECURITY;

-- Restrict new administration tables to server-side access.

REVOKE ALL ON TABLE
    public.admin_cases,
    public.case_activity_logs,
    public.announcements,
    public.admin_audit_logs
FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT, INSERT, UPDATE
ON TABLE public.admin_cases, public.announcements
TO service_role;

GRANT SELECT, INSERT
ON TABLE public.case_activity_logs, public.admin_audit_logs
TO service_role;

-- ==========================================================
-- 10. PROTECT CONFIDENTIAL COLUMNS
-- ==========================================================

-- Existing RLS policies remain in place.
-- Browser queries must select authorized columns explicitly.

REVOKE SELECT, INSERT, UPDATE, DELETE
ON TABLE
    public.profiles,
    public.lawyers,
    public.cyber_reports
FROM PUBLIC, anon, authenticated;

-- Profile permissions

GRANT SELECT (
    id,
    full_name,
    role,
    created_at,
    account_status
)
ON public.profiles
TO authenticated;

GRANT INSERT (
    id,
    full_name,
    role
)
ON public.profiles
TO authenticated;

-- Lawyer permissions

GRANT SELECT (
    id,
    user_id,
    full_name,
    specialization,
    city,
    verification_status,
    created_at,
    bar_council,
    bar_registration_number,
    education,
    experience_years,
    introduction,
    account_status
)
ON public.lawyers
TO anon, authenticated;

GRANT INSERT (
    id,
    user_id,
    full_name,
    specialization,
    city,
    verification_status,
    bar_council,
    bar_registration_number,
    education,
    experience_years,
    introduction
)
ON public.lawyers
TO authenticated;

GRANT UPDATE (
    full_name,
    specialization,
    city,
    bar_council,
    bar_registration_number,
    education,
    experience_years,
    introduction
)
ON public.lawyers
TO authenticated;

-- Cybercrime report permissions

GRANT SELECT (
    id,
    user_id,
    incident_type,
    description,
    incident_date,
    platform,
    internal_status,
    created_at,
    assigned_lawyer_id,
    severity,
    priority,
    is_archived,
    archived_at,
    reviewed_at,
    updated_at
)
ON public.cyber_reports
TO authenticated;

GRANT INSERT (
    id,
    user_id,
    incident_type,
    description,
    incident_date,
    platform
)
ON public.cyber_reports
TO authenticated;

-- Prevent ordinary roles from truncating protected tables.

REVOKE TRUNCATE ON TABLE
    public.profiles,
    public.lawyers,
    public.cyber_reports,
    public.case_evidence,
    public.legal_notes
FROM PUBLIC, anon, authenticated;

-- ==========================================================
-- 11. CREATE DELETION PROTECTION FUNCTION
-- ==========================================================

-- IMPORTANT: This function is created BEFORE the triggers.

CREATE OR REPLACE FUNCTION public.hexguard_block_hard_delete()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    RAISE EXCEPTION
        'Permanent deletion disabled; use an approved archival workflow.';
END;
$$;

REVOKE ALL
ON FUNCTION public.hexguard_block_hard_delete()
FROM PUBLIC, anon, authenticated;

-- ==========================================================
-- 12. CREATE DELETION PROTECTION TRIGGERS
-- ==========================================================

DROP TRIGGER IF EXISTS hexguard_preserve_reports
ON public.cyber_reports;

CREATE TRIGGER hexguard_preserve_reports
BEFORE DELETE ON public.cyber_reports
FOR EACH ROW
EXECUTE FUNCTION public.hexguard_block_hard_delete();

CREATE TRIGGER hexguard_preserve_cases
BEFORE DELETE ON public.admin_cases
FOR EACH ROW
EXECUTE FUNCTION public.hexguard_block_hard_delete();

DROP TRIGGER IF EXISTS hexguard_preserve_evidence
ON public.case_evidence;

CREATE TRIGGER hexguard_preserve_evidence
BEFORE DELETE ON public.case_evidence
FOR EACH ROW
EXECUTE FUNCTION public.hexguard_block_hard_delete();

DROP TRIGGER IF EXISTS hexguard_preserve_notes
ON public.legal_notes;

CREATE TRIGGER hexguard_preserve_notes
BEFORE DELETE ON public.legal_notes
FOR EACH ROW
EXECUTE FUNCTION public.hexguard_block_hard_delete();

DROP TRIGGER IF EXISTS hexguard_preserve_profiles
ON public.profiles;

CREATE TRIGGER hexguard_preserve_profiles
BEFORE DELETE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.hexguard_block_hard_delete();

DROP TRIGGER IF EXISTS hexguard_preserve_lawyers
ON public.lawyers;

CREATE TRIGGER hexguard_preserve_lawyers
BEFORE DELETE ON public.lawyers
FOR EACH ROW
EXECUTE FUNCTION public.hexguard_block_hard_delete();

-- ==========================================================
-- 13. PROTECT AUDIT AND ACTIVITY LOGS
-- ==========================================================

CREATE OR REPLACE FUNCTION public.hexguard_protect_logs()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    RAISE EXCEPTION
        'Activity and audit logs are append-only.';
END;
$$;

REVOKE ALL ON FUNCTION public.hexguard_protect_logs()
FROM PUBLIC, anon, authenticated;

CREATE TRIGGER hexguard_audit_immutable
BEFORE UPDATE OR DELETE ON public.admin_audit_logs
FOR EACH ROW
EXECUTE FUNCTION public.hexguard_protect_logs();

CREATE TRIGGER hexguard_activity_immutable
BEFORE UPDATE OR DELETE ON public.case_activity_logs
FOR EACH ROW
EXECUTE FUNCTION public.hexguard_protect_logs();

-- ==========================================================
-- 14. PROTECT EVIDENCE STORAGE
-- ==========================================================

DROP POLICY IF EXISTS "HexGuard preserve evidence objects"
ON storage.objects;

CREATE POLICY "HexGuard preserve evidence objects"
ON storage.objects
AS RESTRICTIVE
FOR DELETE
TO authenticated
USING (bucket_id <> 'evidence');

-- ==========================================================
-- 15. VERIFY CONFIDENTIAL DATA PERMISSIONS
-- ==========================================================

DO $$
DECLARE
    r text;
BEGIN
    FOREACH r IN ARRAY ARRAY['anon', 'authenticated']
    LOOP

        IF has_column_privilege(
            r, 'public.lawyers', 'admin_notes', 'SELECT'
        )
        OR has_column_privilege(
            r, 'public.lawyers', 'verification_docs_url', 'SELECT'
        )
        OR has_column_privilege(
            r, 'public.cyber_reports', 'admin_notes', 'SELECT'
        )
        OR has_column_privilege(
            r, 'public.cyber_reports', 'evidence_urls', 'SELECT'
        )
        OR has_column_privilege(
            r, 'public.profiles', 'role', 'UPDATE'
        )
        OR has_column_privilege(
            r, 'public.profiles', 'account_status', 'UPDATE'
        )
        OR has_column_privilege(
            r, 'public.profiles', 'account_status', 'INSERT'
        )
        OR has_column_privilege(
            r, 'public.lawyers', 'verification_status', 'UPDATE'
        )
        OR has_column_privilege(
            r, 'public.cyber_reports', 'legal_hold', 'UPDATE'
        )
        OR has_any_column_privilege(
            r, 'public.admin_cases', 'SELECT'
        )
        OR has_any_column_privilege(
            r, 'public.admin_audit_logs', 'SELECT'
        )
        OR has_any_column_privilege(
            r, 'public.case_activity_logs', 'SELECT'
        )
        OR has_any_column_privilege(
            r, 'public.announcements', 'SELECT'
        )
        THEN
            RAISE EXCEPTION
                'Unexpected database privileges for role: %', r;
        END IF;

    END LOOP;
END;
$$;

-- ==========================================================
-- 16. MIGRATION VALIDATION
-- ==========================================================

SELECT
    tablename,
    rowsecurity AS rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- Validation only: no permanent changes.
-- Allow users to submit new cybercrime reports
GRANT INSERT (internal_status)
ON public.cyber_reports
TO authenticated;

DROP POLICY IF EXISTS "Restrict initial cyber report status"
ON public.cyber_reports;

CREATE POLICY "Restrict initial cyber report status"
ON public.cyber_reports
AS RESTRICTIVE
FOR INSERT
TO authenticated
WITH CHECK (
    user_id = auth.uid()
    AND internal_status IN ('draft', 'submitted')
    AND assigned_lawyer_id IS NULL
);

-- Update existing administrator policies to use
-- the new active administrator authorization function.

DROP POLICY IF EXISTS "Admins can view all cyber reports"
ON public.cyber_reports;

CREATE POLICY "Admins can view all cyber reports"
ON public.cyber_reports
FOR SELECT
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can view all lawyer applications"
ON public.lawyers;

CREATE POLICY "Admins can view all lawyer applications"
ON public.lawyers
FOR SELECT
TO authenticated
USING (public.is_admin());
ROLLBACK;