-- HEXGUARD: reviewed administrative writes, validation version.
-- Run the entire script in Supabase SQL Editor. Final ROLLBACK is intentional.
-- After successful review, replace only the final ROLLBACK with COMMIT.
-- Requires the previously applied admin portal migration (13 public tables).
-- Do not apply twice automatically through a second migration system.
BEGIN;

DO $$
BEGIN
  IF to_regclass('public.admin_cases') IS NULL
     OR to_regclass('public.case_activity_logs') IS NULL
     OR to_regclass('public.admin_audit_logs') IS NULL
     OR to_regclass('public.announcements') IS NULL THEN
    RAISE EXCEPTION 'The administration schema must be applied first.';
  END IF;
END;
$$;

-- Direct requests from suspended, blocked or soft-deleted accounts must
-- fail even if a previously issued authentication token remains valid.
CREATE OR REPLACE FUNCTION public.hexguard_active_account()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.account_status = 'active'
      AND p.deleted_at IS NULL
  );
$$;
REVOKE ALL ON FUNCTION public.hexguard_active_account()
FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.hexguard_active_account()
TO authenticated;

-- Preserve original permissive policies and add an account-status gate.
-- Profiles are deliberately excluded to allow users to read their own
-- account status and create their own client profile under existing RLS.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'appointments','case_evidence','cyber_reports','lawyers',
    'legal_notes','message_scans','notifications','url_scans'
  ] LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I',
      'HexGuard active account required', t);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING (public.hexguard_active_account()) WITH CHECK (public.hexguard_active_account())',
      'HexGuard active account required', t
    );
  END LOOP;
END;
$$;

DROP POLICY IF EXISTS "HexGuard active evidence account"
ON storage.objects;
CREATE POLICY "HexGuard active evidence account" ON storage.objects
AS RESTRICTIVE FOR ALL TO authenticated
USING (bucket_id <> 'evidence' OR public.hexguard_active_account())
WITH CHECK (bucket_id <> 'evidence' OR public.hexguard_active_account());

-- Public lawyer listings must not advertise suspended or removed accounts.
-- The helper reveals only whether an otherwise public listing is visible.
CREATE OR REPLACE FUNCTION public.hexguard_public_lawyer_visible(p_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.lawyers l
    JOIN public.profiles p ON p.id = l.user_id
    WHERE l.id = p_id
      AND l.verification_status IN ('approved', 'verified')
      AND l.account_status = 'active'
      AND l.deleted_at IS NULL
      AND p.account_status = 'active'
      AND p.deleted_at IS NULL
      AND p.role = 'lawyer'
  );
$$;
REVOKE ALL ON FUNCTION public.hexguard_public_lawyer_visible(uuid)
FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.hexguard_public_lawyer_visible(uuid)
TO anon, authenticated;

DROP POLICY IF EXISTS "HexGuard public active lawyer listing" ON public.lawyers;
CREATE POLICY "HexGuard public active lawyer listing" ON public.lawyers
AS RESTRICTIVE FOR SELECT TO anon
USING (public.hexguard_public_lawyer_visible(id));

DROP POLICY IF EXISTS "HexGuard signed-in lawyer listing scope" ON public.lawyers;
CREATE POLICY "HexGuard signed-in lawyer listing scope" ON public.lawyers
AS RESTRICTIVE FOR SELECT TO authenticated
USING (
  public.hexguard_public_lawyer_visible(id)
  OR user_id = auth.uid()
  OR public.is_admin()
);

-- Supersede the old direct case-assignment RPC. The reviewed server-only
-- RPC below checks both account state and trusted admin metadata.
DO $$
BEGIN
  IF to_regprocedure('public.admin_assign_case(uuid,uuid)') IS NOT NULL THEN
    EXECUTE 'REVOKE EXECUTE ON FUNCTION public.admin_assign_case(uuid,uuid) FROM PUBLIC, anon, authenticated';
  END IF;
END;
$$;

-- Private helper used only inside the reviewed server-only routines.
CREATE OR REPLACE FUNCTION public.hexguard_assert_active_admin(p_actor uuid)
RETURNS void LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  PERFORM 1 FROM public.profiles p
  JOIN auth.users u ON u.id = p.id
  WHERE p.id = p_actor
    AND p.role = 'admin'
    AND p.account_status = 'active'
    AND p.deleted_at IS NULL
    AND (u.raw_app_meta_data ->> 'role') = 'admin'
  FOR SHARE OF p;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Active administrator required.' USING ERRCODE = '42501';
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.hexguard_assert_active_admin(uuid)
FROM PUBLIC, anon, authenticated, service_role;

-- Account status changes, including reversible soft deletion.
-- Target administrators cannot be changed by this routine, including
-- the current or last administrator. No Auth user is physically deleted.
CREATE OR REPLACE FUNCTION public.hexguard_admin_set_status(
  p_actor uuid, p_ids uuid[], p_status text, p_reason text
)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_target record;
  v_count integer := 0;
BEGIN
  PERFORM public.hexguard_assert_active_admin(p_actor);

  IF p_ids IS NULL OR cardinality(p_ids) NOT BETWEEN 1 AND 100
     OR EXISTS (SELECT 1 FROM unnest(p_ids) AS q(id) WHERE q.id IS NULL)
     OR (SELECT count(DISTINCT q.id) FROM unnest(p_ids) AS q(id)) <> cardinality(p_ids)
     OR p_status IS NULL
     OR p_status NOT IN ('active','suspended','blocked','soft_deleted')
     OR p_reason IS NULL OR char_length(btrim(p_reason)) NOT BETWEEN 1 AND 500 THEN
    RAISE EXCEPTION 'Invalid account status request.' USING ERRCODE = '22023';
  END IF;

  FOR v_target IN
    SELECT p.id, p.role, p.account_status, p.deleted_at,
           u.raw_app_meta_data
    FROM public.profiles p
    JOIN auth.users u ON u.id = p.id
    WHERE p.id = ANY(p_ids)
    ORDER BY p.id
    FOR UPDATE OF p
  LOOP
    IF v_target.id = p_actor OR v_target.role = 'admin'
       OR COALESCE(v_target.raw_app_meta_data ->> 'role','') = 'admin' THEN
      RAISE EXCEPTION 'Administrator accounts are protected.' USING ERRCODE = '42501';
    END IF;

    UPDATE public.profiles
    SET account_status = p_status,
        suspended_reason = CASE WHEN p_status = 'active' THEN NULL ELSE btrim(p_reason) END,
        suspended_at = CASE WHEN p_status IN ('suspended','blocked') THEN now() ELSE NULL END,
        deleted_at = CASE WHEN p_status = 'soft_deleted' THEN COALESCE(v_target.deleted_at, now()) ELSE NULL END,
        updated_at = now()
    WHERE id = v_target.id;

    INSERT INTO public.admin_audit_logs
      (admin_id, admin_email, action, entity_type, entity_id, previous_values, new_values, reason)
    VALUES
      (p_actor, (SELECT email FROM auth.users WHERE id = p_actor),
       'user.status.' || p_status, 'user', v_target.id::text,
       jsonb_build_object('account_status',v_target.account_status),
       jsonb_build_object('account_status',p_status), btrim(p_reason));

    v_count := v_count + 1;
  END LOOP;

  IF v_count <> cardinality(p_ids) THEN
    RAISE EXCEPTION 'A selected account has no matching profile.' USING ERRCODE = 'P0002';
  END IF;

  RETURN v_count;
END;
$$;
REVOKE ALL ON FUNCTION public.hexguard_admin_set_status(uuid,uuid[],text,text)
FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.hexguard_admin_set_status(uuid,uuid[],text,text)
TO service_role;

-- Assign/unassign an eligible lawyer or update a case status.
-- Case, linked report, audit, activity and notifications change atomically.
CREATE OR REPLACE FUNCTION public.hexguard_admin_update_case(
  p_actor uuid, p_id uuid, p_source text, p_status text,
  p_assign boolean, p_lawyer uuid, p_reason text, p_notify boolean
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_case public.admin_cases%ROWTYPE;
  v_report public.cyber_reports%ROWTYPE;
  v_case_id uuid;
  v_report_id uuid;
  v_client_id uuid;
  v_lawyer_user uuid;
  v_before jsonb;
  v_after jsonb;
BEGIN
  PERFORM public.hexguard_assert_active_admin(p_actor);

  IF p_id IS NULL OR p_source IS NULL OR p_source NOT IN ('admin_cases','cyber_reports')
     OR p_assign IS NULL
     OR (NOT p_assign AND p_status IS NULL)
     OR (NOT p_assign AND p_lawyer IS NOT NULL)
     OR (p_status IS NOT NULL AND p_status NOT IN ('pending','under_review','in_progress','resolved','rejected','closed'))
     OR p_reason IS NULL OR char_length(btrim(p_reason)) NOT BETWEEN 1 AND 500 THEN
    RAISE EXCEPTION 'Invalid case update.' USING ERRCODE = '22023';
  END IF;

  IF p_assign AND p_lawyer IS NOT NULL THEN
    SELECT l.user_id INTO v_lawyer_user
    FROM public.lawyers l
    JOIN public.profiles p ON p.id = l.user_id
    JOIN auth.users u ON u.id = l.user_id
    WHERE l.id = p_lawyer AND l.verification_status IN ('approved','verified')
      AND l.account_status = 'active' AND l.deleted_at IS NULL
      AND p.role = 'lawyer' AND p.account_status = 'active'
      AND p.deleted_at IS NULL
      AND COALESCE(u.raw_app_meta_data ->> 'role','') <> 'admin'
    FOR SHARE OF l,p;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Choose an approved, active lawyer with a lawyer account.' USING ERRCODE = '22023';
    END IF;
  END IF;

  IF p_source = 'admin_cases' THEN
    SELECT * INTO v_case FROM public.admin_cases WHERE id = p_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Case not found.' USING ERRCODE = 'P0002';
    END IF;
    IF v_case.deleted_at IS NOT NULL OR v_case.is_archived THEN
      RAISE EXCEPTION 'Archived or removed cases cannot be changed.' USING ERRCODE = '22023';
    END IF;

    v_case_id := v_case.id;
    v_report_id := v_case.source_report_id;
    v_client_id := v_case.user_id;
    v_before := jsonb_build_object('status',v_case.status,'assigned_lawyer_id',v_case.assigned_lawyer_id);

    IF v_report_id IS NOT NULL THEN
      SELECT * INTO v_report FROM public.cyber_reports WHERE id = v_report_id FOR UPDATE;
      IF NOT FOUND OR v_report.is_archived THEN
        RAISE EXCEPTION 'The linked report is unavailable or archived.' USING ERRCODE = '22023';
      END IF;
    END IF;

    UPDATE public.admin_cases
    SET status = COALESCE(p_status,status),
        assigned_lawyer_id = CASE WHEN p_assign THEN p_lawyer ELSE assigned_lawyer_id END,
        updated_at = now()
    WHERE id = p_id
    RETURNING * INTO v_case;

    IF v_report_id IS NOT NULL THEN
      UPDATE public.cyber_reports
      SET internal_status = COALESCE(p_status,internal_status),
          assigned_lawyer_id = CASE WHEN p_assign THEN p_lawyer ELSE assigned_lawyer_id END,
          updated_at = now()
      WHERE id = v_report_id;
    END IF;

    v_after := jsonb_build_object('status',v_case.status,'assigned_lawyer_id',v_case.assigned_lawyer_id);
  ELSE
    SELECT * INTO v_report FROM public.cyber_reports WHERE id = p_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Report not found.' USING ERRCODE = 'P0002';
    END IF;
    IF v_report.is_archived OR EXISTS (SELECT 1 FROM public.admin_cases c WHERE c.source_report_id = p_id) THEN
      RAISE EXCEPTION 'Use the linked formal case or an unarchived report.' USING ERRCODE = '22023';
    END IF;
    v_report_id := v_report.id;
    v_client_id := v_report.user_id;
    v_before := jsonb_build_object('status',v_report.internal_status,'assigned_lawyer_id',v_report.assigned_lawyer_id);

    UPDATE public.cyber_reports
    SET internal_status = COALESCE(p_status,internal_status),
        assigned_lawyer_id = CASE WHEN p_assign THEN p_lawyer ELSE assigned_lawyer_id END,
        updated_at = now()
    WHERE id = p_id
    RETURNING * INTO v_report;

    v_after := jsonb_build_object('status',v_report.internal_status,'assigned_lawyer_id',v_report.assigned_lawyer_id);
  END IF;

  INSERT INTO public.case_activity_logs
    (case_id,report_id,actor_id,actor_role,action,previous_value,new_value,note)
  VALUES (v_case_id,v_report_id,p_actor,'admin','Case status or lawyer assignment updated',
          v_before,v_after,btrim(p_reason));

  INSERT INTO public.admin_audit_logs
    (admin_id,admin_email,action,entity_type,entity_id,previous_values,new_values,reason)
  VALUES (p_actor,(SELECT email FROM auth.users WHERE id = p_actor),
          'case.update',CASE WHEN v_case_id IS NULL THEN 'report' ELSE 'case' END,
          p_id::text,v_before,v_after,btrim(p_reason));

  IF p_notify AND v_client_id IS NOT NULL THEN
    INSERT INTO public.notifications
      (recipient_id,title,message,notification_type,is_read)
    SELECT p.id,'Case update','Your case status or lawyer assignment was updated. Sign in to HexGuard to review it.',
           'case_update',false
    FROM public.profiles p WHERE p.id = v_client_id
      AND p.account_status = 'active' AND p.deleted_at IS NULL;
  END IF;

  IF p_assign AND v_lawyer_user IS NOT NULL THEN
    INSERT INTO public.notifications
      (recipient_id,title,message,notification_type,is_read)
    VALUES (v_lawyer_user,'New case assignment','A case was assigned to you. Review your authorized cases in HexGuard.',
            'case_assignment',false);
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.hexguard_admin_update_case(uuid,uuid,text,text,boolean,uuid,text,boolean)
FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.hexguard_admin_update_case(uuid,uuid,text,text,boolean,uuid,text,boolean)
TO service_role;

-- Publish an announcement and fan out notifications in one transaction.
CREATE OR REPLACE FUNCTION public.hexguard_admin_publish_announcement(
  p_actor uuid, p_title text, p_message text, p_target text, p_severity text, p_expires timestamptz
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v_announcement public.announcements%ROWTYPE;
BEGIN
  PERFORM public.hexguard_assert_active_admin(p_actor);
  IF p_title IS NULL OR char_length(btrim(p_title)) NOT BETWEEN 1 AND 180
     OR p_message IS NULL OR char_length(btrim(p_message)) NOT BETWEEN 1 AND 3000
     OR p_target IS NULL OR p_target NOT IN ('all','client','lawyer')
     OR p_severity IS NULL OR p_severity NOT IN ('info','warning','critical','success')
     OR (p_expires IS NOT NULL AND p_expires <= now()) THEN
    RAISE EXCEPTION 'Invalid announcement content or expiry.' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.announcements (title,message,severity,target_role,created_by,expires_at)
  VALUES (btrim(p_title),btrim(p_message),p_severity,p_target,p_actor,p_expires)
  RETURNING * INTO v_announcement;

  INSERT INTO public.notifications (recipient_id,title,message,notification_type,is_read)
  SELECT p.id,'[Announcement] ' || btrim(p_title),btrim(p_message),'announcement',false
  FROM public.profiles p
  WHERE p.account_status = 'active' AND p.deleted_at IS NULL
    AND (p_target = 'all' OR p.role = p_target);

  INSERT INTO public.admin_audit_logs
    (admin_id,admin_email,action,entity_type,entity_id,new_values)
  VALUES (p_actor,(SELECT email FROM auth.users WHERE id = p_actor),
          'announcement.publish','announcement',v_announcement.id::text,
          jsonb_build_object('title',v_announcement.title,'target_role',p_target,'severity',p_severity));
  RETURN to_jsonb(v_announcement);
END;
$$;
REVOKE ALL ON FUNCTION public.hexguard_admin_publish_announcement(uuid,text,text,text,text,timestamptz)
FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.hexguard_admin_publish_announcement(uuid,text,text,text,text,timestamptz)
TO service_role;

-- Assert that normal API roles cannot invoke any of the privileged mutations.
DO $$
DECLARE r text; f text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP
    FOREACH f IN ARRAY ARRAY[
      'public.hexguard_assert_active_admin(uuid)',
      'public.hexguard_admin_set_status(uuid,uuid[],text,text)',
      'public.hexguard_admin_update_case(uuid,uuid,text,text,boolean,uuid,text,boolean)',
      'public.hexguard_admin_publish_announcement(uuid,text,text,text,text,timestamptz)'
    ] LOOP
      IF has_function_privilege(r,f,'EXECUTE') THEN
        RAISE EXCEPTION 'Unexpected routine privileges for % on %.', r, f;
      END IF;
    END LOOP;
  END LOOP;
END;
$$;

-- SQL validation only. Replace with COMMIT only after review.
COMMIT;
