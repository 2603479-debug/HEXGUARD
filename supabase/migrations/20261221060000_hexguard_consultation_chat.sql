-- Consultation messaging. Install once, after hexguard_admin_assign_consultation.
-- No existing appointments or messages are changed by this migration.
BEGIN;

CREATE TABLE public.hexguard_chat_rooms (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_id uuid NOT NULL REFERENCES public.appointments(id) ON DELETE RESTRICT,
    client_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    lawyer_id uuid NOT NULL REFERENCES public.lawyers(id) ON DELETE RESTRICT,
    lawyer_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    created_at timestamptz NOT NULL DEFAULT now(),
    closed_at timestamptz,
    CHECK (client_id <> lawyer_user_id)
);
CREATE UNIQUE INDEX hexguard_chat_one_open_room
    ON public.hexguard_chat_rooms(appointment_id) WHERE closed_at IS NULL;
CREATE INDEX hexguard_chat_rooms_client_idx ON public.hexguard_chat_rooms(client_id);
CREATE INDEX hexguard_chat_rooms_lawyer_idx ON public.hexguard_chat_rooms(lawyer_user_id);

CREATE TABLE public.hexguard_chat_messages (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    room_id uuid NOT NULL REFERENCES public.hexguard_chat_rooms(id) ON DELETE RESTRICT,
    sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    client_message_id uuid NOT NULL,
    body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (sender_id, client_message_id)
);
CREATE INDEX hexguard_chat_messages_room_idx ON public.hexguard_chat_messages(room_id, id DESC);
CREATE INDEX hexguard_chat_messages_rate_idx ON public.hexguard_chat_messages(sender_id, created_at DESC);

-- The tables are not directly accessible over normal application API roles.
-- Only the narrowly scoped, identity-checked routines below are exposed.
ALTER TABLE public.hexguard_chat_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hexguard_chat_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.hexguard_chat_rooms, public.hexguard_chat_messages
    FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON SEQUENCE public.hexguard_chat_messages_id_seq
    FROM PUBLIC, anon, authenticated, service_role;

-- Internal helper: both parties must be active and the current consultation
-- must still match the exact client/lawyer pair for which the room was created.
CREATE FUNCTION public.hexguard_chat_has_access(p_room_id uuid, p_write boolean)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.hexguard_chat_rooms r
        JOIN public.appointments a ON a.id = r.appointment_id
        JOIN public.lawyers l ON l.id = r.lawyer_id
        JOIN public.profiles cp ON cp.id = r.client_id
        JOIN public.profiles lp ON lp.id = r.lawyer_user_id
        JOIN auth.users cu ON cu.id = r.client_id
        JOIN auth.users lu ON lu.id = r.lawyer_user_id
        WHERE r.id = p_room_id
          AND r.closed_at IS NULL
          AND a.client_id = r.client_id
          AND a.lawyer_id = r.lawyer_id
          AND l.user_id = r.lawyer_user_id
          AND l.verification_status = 'approved'
          AND l.account_status = 'active'
          AND l.deleted_at IS NULL
          AND cp.role = 'client' AND lp.role = 'lawyer'
          AND cp.account_status = 'active' AND lp.account_status = 'active'
          AND cp.deleted_at IS NULL AND lp.deleted_at IS NULL
          AND cu.deleted_at IS NULL AND lu.deleted_at IS NULL
          AND cu.email_confirmed_at IS NOT NULL AND lu.email_confirmed_at IS NOT NULL
          AND (cu.banned_until IS NULL OR cu.banned_until <= now())
          AND (lu.banned_until IS NULL OR lu.banned_until <= now())
          AND coalesce(cu.raw_app_meta_data ->> 'role', '') <> 'admin'
          AND coalesce(lu.raw_app_meta_data ->> 'role', '') <> 'admin'
          AND auth.uid() IN (r.client_id, r.lawyer_user_id)
          AND (CASE WHEN p_write THEN a.status IN ('pending','confirmed','accepted')
                    ELSE a.status IN ('pending','confirmed','accepted','completed')
               END)
    );
$$;
REVOKE ALL ON FUNCTION public.hexguard_chat_has_access(uuid, boolean)
    FROM PUBLIC, anon, authenticated, service_role;

-- Wrap the existing reviewed assignment function, which validates the admin,
-- expected assignment, client and lawyer, locks the appointment, and audits it.
-- Both assignment and opening the room are committed or rolled back together.
CREATE FUNCTION public.hexguard_admin_assign_consultation_chat(
    p_admin_id uuid, p_appointment_id uuid, p_lawyer_id uuid,
    p_expected_lawyer_id uuid, p_reason text
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    v_result jsonb;
    v_client_id uuid;
    v_lawyer_user_id uuid;
    v_room_id uuid;
BEGIN
    v_result := public.hexguard_admin_assign_consultation(
        p_admin_id, p_appointment_id, p_lawyer_id, p_expected_lawyer_id, p_reason
    );
    IF (v_result ->> 'success') IS DISTINCT FROM 'true' THEN
        RAISE EXCEPTION 'Assignment did not succeed.';
    END IF;

    SELECT a.client_id, l.user_id INTO STRICT v_client_id, v_lawyer_user_id
    FROM public.appointments a
    JOIN public.lawyers l ON l.id = a.lawyer_id
    WHERE a.id = p_appointment_id AND a.lawyer_id = p_lawyer_id
      AND a.status = 'pending'
    FOR UPDATE OF a;

    -- Archive any room for a different lawyer or participant. No old messages
    -- are copied to the replacement room.
    UPDATE public.hexguard_chat_rooms SET closed_at = now()
    WHERE appointment_id = p_appointment_id AND closed_at IS NULL
      AND (client_id IS DISTINCT FROM v_client_id
           OR lawyer_id IS DISTINCT FROM p_lawyer_id
           OR lawyer_user_id IS DISTINCT FROM v_lawyer_user_id);

    SELECT r.id INTO v_room_id
    FROM public.hexguard_chat_rooms r
    WHERE r.appointment_id = p_appointment_id AND r.closed_at IS NULL;
    IF NOT FOUND THEN
        INSERT INTO public.hexguard_chat_rooms (
            appointment_id, client_id, lawyer_id, lawyer_user_id
        ) VALUES (
            p_appointment_id, v_client_id, p_lawyer_id, v_lawyer_user_id
        ) RETURNING id INTO v_room_id;

        INSERT INTO public.notifications (recipient_id, title, message, notification_type)
        VALUES
            (v_client_id, 'Consultation chat available',
             'Your private consultation room is ready. Open /consultation-chat.', 'general'),
            (v_lawyer_user_id, 'Consultation chat available',
             'Your private consultation room is ready. Open /consultation-chat.', 'general');

        INSERT INTO public.admin_audit_logs
            (admin_id, action, entity_type, entity_id, new_values, reason)
        VALUES
            (p_admin_id, 'open_consultation_chat', 'appointment', p_appointment_id::text,
             jsonb_build_object('room_id', v_room_id, 'lawyer_id', p_lawyer_id),
             trim(p_reason));
    END IF;

    RETURN jsonb_build_object('success', true,
        'message', 'Lawyer assigned and consultation chat is ready.');
END;
$$;
REVOKE ALL ON FUNCTION public.hexguard_admin_assign_consultation_chat(uuid,uuid,uuid,uuid,text)
    FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.hexguard_admin_assign_consultation_chat(uuid,uuid,uuid,uuid,text)
    TO service_role;

-- Each caller sees only their own currently accessible room list.
CREATE FUNCTION public.hexguard_chat_list()
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
    SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.created_at DESC), '[]'::jsonb)
    FROM (
        SELECT r.id AS room_id, r.created_at, a.appointment_date, a.status,
               CASE WHEN auth.uid() = r.client_id THEN l.full_name
                    ELSE coalesce(cp.full_name, 'Client') END AS peer_name,
               CASE WHEN auth.uid() = r.client_id THEN 'lawyer' ELSE 'client' END AS peer_role,
               a.status IN ('pending','confirmed','accepted') AS can_send
        FROM public.hexguard_chat_rooms r
        JOIN public.appointments a ON a.id = r.appointment_id
        JOIN public.lawyers l ON l.id = r.lawyer_id
        JOIN public.profiles cp ON cp.id = r.client_id
        WHERE auth.uid() IN (r.client_id, r.lawyer_user_id)
          AND public.hexguard_chat_has_access(r.id, false)
        ORDER BY r.created_at DESC LIMIT 100
    ) t;
$$;

-- Return up to 100 messages per page, with an older-history cursor.
-- Return sender direction, not the other participant's underlying account ID.
CREATE FUNCTION public.hexguard_chat_read(p_room_id uuid, p_before_id bigint DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    v_messages jsonb;
    v_older boolean;
BEGIN
    IF NOT public.hexguard_chat_has_access(p_room_id, false) THEN
        RAISE EXCEPTION 'Consultation chat is unavailable.';
    END IF;
    WITH batch AS (
        SELECT m.id, m.body, m.created_at, (m.sender_id = auth.uid()) AS mine
        FROM public.hexguard_chat_messages m
        WHERE m.room_id = p_room_id
          AND (p_before_id IS NULL OR m.id < p_before_id)
        ORDER BY m.id DESC LIMIT 101
    ), visible AS (
        SELECT * FROM batch ORDER BY id DESC LIMIT 100
    )
    SELECT coalesce(
        (SELECT jsonb_agg(jsonb_build_object('id', v.id::text,
             'body', v.body, 'created_at', v.created_at, 'mine', v.mine)
             ORDER BY v.id ASC) FROM visible), '[]'::jsonb),
        (SELECT count(*) > 100 FROM batch)
    INTO v_messages, v_older;

    RETURN jsonb_build_object('messages', v_messages, 'has_older', v_older,
        'can_send', public.hexguard_chat_has_access(p_room_id, true));
END;
$$;

-- Derive sender from Supabase Auth; no caller-provided sender or recipient.
-- Serialize sends per sender for rate limiting and with the appointment
-- assignment lock to avoid sending into a newly reassigned room.
CREATE FUNCTION public.hexguard_chat_send(
    p_room_id uuid, p_body text, p_client_message_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    v_sender uuid := auth.uid();
    v_body text := trim(coalesce(p_body, ''));
    v_appointment_id uuid;
    v_existing_room uuid;
    v_existing_body text;
BEGIN
    IF v_sender IS NULL OR NOT public.hexguard_chat_has_access(p_room_id, true) THEN
        RAISE EXCEPTION 'Consultation chat is unavailable.';
    END IF;
    IF char_length(v_body) NOT BETWEEN 1 AND 2000 OR p_client_message_id IS NULL THEN
        RAISE EXCEPTION 'Enter a message of 1 to 2000 characters.';
    END IF;

    PERFORM pg_advisory_xact_lock(hashtextextended('hexguard-chat:' || v_sender::text, 0));
    SELECT r.appointment_id INTO v_appointment_id
    FROM public.hexguard_chat_rooms r WHERE r.id = p_room_id;
    PERFORM 1 FROM public.appointments WHERE id = v_appointment_id FOR UPDATE;
    IF NOT public.hexguard_chat_has_access(p_room_id, true) THEN
        RAISE EXCEPTION 'Consultation chat is unavailable.';
    END IF;

    SELECT m.room_id, m.body INTO v_existing_room, v_existing_body
    FROM public.hexguard_chat_messages m
    WHERE m.sender_id = v_sender AND m.client_message_id = p_client_message_id;
    IF FOUND THEN
        IF v_existing_room <> p_room_id OR v_existing_body <> v_body THEN
            RAISE EXCEPTION 'Message request conflict.';
        END IF;
        RETURN jsonb_build_object('success', true);
    END IF;

    IF (SELECT count(*) FROM public.hexguard_chat_messages m
        WHERE m.sender_id = v_sender AND m.created_at >= now() - interval '1 minute') >= 12 THEN
        RAISE EXCEPTION 'Too many messages. Wait a minute before sending again.';
    END IF;

    INSERT INTO public.hexguard_chat_messages (room_id, sender_id, client_message_id, body)
    VALUES (p_room_id, v_sender, p_client_message_id, v_body);
    RETURN jsonb_build_object('success', true);
END;
$$;

REVOKE ALL ON FUNCTION public.hexguard_chat_list() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.hexguard_chat_read(uuid,bigint) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.hexguard_chat_send(uuid,text,uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.hexguard_chat_list() TO authenticated;
GRANT EXECUTE ON FUNCTION public.hexguard_chat_read(uuid,bigint) TO authenticated;
GRANT EXECUTE ON FUNCTION public.hexguard_chat_send(uuid,text,uuid) TO authenticated;

NOTIFY pgrst, 'reload schema';
COMMIT;
