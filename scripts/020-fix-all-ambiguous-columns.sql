-- Corriger toutes les fonctions avec des ambiguïtés de colonnes

-- 1. Corriger la fonction check_room_access
DROP FUNCTION IF EXISTS check_room_access(text, text);

CREATE OR REPLACE FUNCTION check_room_access(p_room_code text, p_user_email text)
RETURNS TABLE(
    has_access boolean,
    access_type text,
    room_id uuid,
    owner_email text
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_room_id uuid;
    v_owner_email text;
    v_access_type text;
BEGIN
    -- Définir le contexte utilisateur
    PERFORM set_config('app.current_user_email', p_user_email, true);
    
    -- Trouver la room avec des références qualifiées
    SELECT r.id, r.owner_email INTO v_room_id, v_owner_email
    FROM rooms r 
    WHERE r.code = p_room_code;
    
    IF v_room_id IS NULL THEN
        RETURN QUERY SELECT false, ''::text, NULL::uuid, ''::text;
        RETURN;
    END IF;
    
    -- Vérifier si propriétaire
    IF v_owner_email = p_user_email THEN
        RETURN QUERY SELECT true, 'owner'::text, v_room_id, v_owner_email;
        RETURN;
    END IF;
    
    -- Vérifier l'accès partagé avec des références qualifiées
    SELECT ra.access_type INTO v_access_type
    FROM room_access ra 
    WHERE ra.room_id = v_room_id AND ra.user_email = p_user_email;
    
    IF v_access_type IS NOT NULL THEN
        RETURN QUERY SELECT true, v_access_type, v_room_id, v_owner_email;
    ELSE
        RETURN QUERY SELECT false, ''::text, v_room_id, v_owner_email;
    END IF;
END;
$$;

-- 2. Corriger la fonction join_room
DROP FUNCTION IF EXISTS join_room(text, text);

CREATE OR REPLACE FUNCTION join_room(p_room_code text, p_user_email text)
RETURNS TABLE(
    success boolean,
    message text,
    room_id uuid,
    room_code_out text,
    owner_email text,
    access_type text
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_room_id uuid;
    v_owner_email text;
    v_existing_access text;
BEGIN
    -- Définir le contexte utilisateur
    PERFORM set_config('app.current_user_email', p_user_email, true);
    
    -- Vérifier si la room existe avec des références qualifiées
    SELECT r.id, r.owner_email INTO v_room_id, v_owner_email
    FROM rooms r 
    WHERE r.code = p_room_code;
    
    IF v_room_id IS NULL THEN
        RETURN QUERY SELECT false, 'Room non trouvée'::text, NULL::uuid, ''::text, ''::text, ''::text;
        RETURN;
    END IF;
    
    -- Vérifier si l'utilisateur est déjà le propriétaire
    IF v_owner_email = p_user_email THEN
        RETURN QUERY SELECT true, 'Vous êtes le propriétaire de cette room'::text, v_room_id, p_room_code, v_owner_email, 'owner'::text;
        RETURN;
    END IF;
    
    -- Vérifier si l'utilisateur a déjà accès avec des références qualifiées
    SELECT ra.access_type INTO v_existing_access
    FROM room_access ra 
    WHERE ra.room_id = v_room_id AND ra.user_email = p_user_email;
    
    IF v_existing_access IS NOT NULL THEN
        RETURN QUERY SELECT true, 'Vous avez déjà accès à cette room'::text, v_room_id, p_room_code, v_owner_email, v_existing_access;
        RETURN;
    END IF;
    
    -- Accorder l'accès en tant qu'éditeur
    INSERT INTO room_access (room_id, user_email, access_type, granted_by)
    VALUES (v_room_id, p_user_email, 'editor', v_owner_email);
    
    RETURN QUERY SELECT true, 'Accès accordé à la room'::text, v_room_id, p_room_code, v_owner_email, 'editor'::text;
END;
$$;

-- 3. Corriger la fonction get_room_complete_data
DROP FUNCTION IF EXISTS get_room_complete_data(text, text);

CREATE OR REPLACE FUNCTION get_room_complete_data(p_room_code text, p_user_email text)
RETURNS TABLE(
    -- Room data
    room_id uuid,
    room_code_out text,
    room_owner_email text,
    room_created_at timestamptz,
    -- Baby data
    baby_id uuid,
    baby_name text,
    baby_date_naissance date,
    baby_semaines_gestation decimal(3,1),
    baby_created_at timestamptz,
    -- Log data
    log_id uuid,
    log_timestamp timestamptz,
    log_milk_quantity integer,
    log_milk_type text,
    log_pipi boolean,
    log_caca boolean,
    log_remarque text,
    log_poids integer,
    log_created_at timestamptz
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Définir le contexte utilisateur
    PERFORM set_config('app.current_user_email', p_user_email, true);
    
    -- Retourner toutes les données de la room avec ses bébés et logs
    RETURN QUERY
    SELECT 
        r.id as room_id,
        r.code as room_code_out,
        r.owner_email as room_owner_email,
        r.created_at as room_created_at,
        b.id as baby_id,
        b.name as baby_name,
        b.date_naissance as baby_date_naissance,
        b.semaines_gestation as baby_semaines_gestation,
        b.created_at as baby_created_at,
        l.id as log_id,
        l.timestamp as log_timestamp,
        l.milk_quantity as log_milk_quantity,
        l.milk_type as log_milk_type,
        l.pipi as log_pipi,
        l.caca as log_caca,
        l.remarque as log_remarque,
        l.poids as log_poids,
        l.created_at as log_created_at
    FROM rooms r
    LEFT JOIN babies b ON r.id = b.room_id
    LEFT JOIN logs l ON b.id = l.baby_id
    WHERE r.code = p_room_code 
    AND (
        r.owner_email = p_user_email
        OR
        r.id IN (
            SELECT ra.room_id FROM room_access ra 
            WHERE ra.user_email = p_user_email
        )
    )
    ORDER BY b.created_at ASC, l.timestamp DESC;
END;
$$;

-- 4. Corriger la fonction get_room_babies
DROP FUNCTION IF EXISTS get_room_babies(uuid, text);

CREATE OR REPLACE FUNCTION get_room_babies(p_room_id uuid, p_user_email text)
RETURNS TABLE(
    baby_id uuid,
    baby_name text,
    baby_date_naissance date,
    baby_semaines_gestation decimal(3,1),
    baby_created_at timestamptz
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    room_owner text;
    has_access boolean := false;
BEGIN
    -- Vérifier que l'utilisateur est propriétaire de la room
    SELECT r.owner_email INTO room_owner FROM rooms r WHERE r.id = p_room_id;
    
    IF room_owner IS NULL THEN
        RETURN;
    END IF;
    
    -- Vérifier si l'utilisateur est propriétaire ou a accès
    IF room_owner = p_user_email THEN
        has_access := true;
    ELSE
        -- Vérifier l'accès partagé
        SELECT EXISTS(
            SELECT 1 FROM room_access ra 
            WHERE ra.room_id = p_room_id AND ra.user_email = p_user_email
        ) INTO has_access;
    END IF;
    
    IF NOT has_access THEN
        RETURN;
    END IF;
    
    -- Définir le contexte utilisateur
    PERFORM set_config('app.current_user_email', p_user_email, true);
    
    -- Retourner les bébés de la room
    RETURN QUERY
    SELECT 
        b.id as baby_id,
        b.name as baby_name,
        b.date_naissance as baby_date_naissance,
        b.semaines_gestation as baby_semaines_gestation,
        b.created_at as baby_created_at
    FROM babies b
    WHERE b.room_id = p_room_id
    ORDER BY b.created_at ASC;
END;
$$;

-- 5. Corriger la fonction get_baby_logs
DROP FUNCTION IF EXISTS get_baby_logs(uuid, text);

CREATE OR REPLACE FUNCTION get_baby_logs(p_baby_id uuid, p_user_email text)
RETURNS TABLE(
    log_id uuid,
    log_timestamp timestamptz,
    log_milk_quantity integer,
    log_milk_type text,
    log_pipi boolean,
    log_caca boolean,
    log_remarque text,
    log_poids integer,
    log_created_at timestamptz
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    room_owner text;
    has_access boolean := false;
BEGIN
    -- Vérifier que l'utilisateur est propriétaire de la room du bébé
    SELECT r.owner_email INTO room_owner
    FROM babies b
    JOIN rooms r ON b.room_id = r.id
    WHERE b.id = p_baby_id;
    
    IF room_owner IS NULL THEN
        RETURN;
    END IF;
    
    -- Vérifier si l'utilisateur est propriétaire ou a accès
    IF room_owner = p_user_email THEN
        has_access := true;
    ELSE
        -- Vérifier l'accès partagé
        SELECT EXISTS(
            SELECT 1 FROM babies b
            JOIN room_access ra ON b.room_id = ra.room_id
            WHERE b.id = p_baby_id AND ra.user_email = p_user_email
        ) INTO has_access;
    END IF;
    
    IF NOT has_access THEN
        RETURN;
    END IF;
    
    -- Définir le contexte utilisateur
    PERFORM set_config('app.current_user_email', p_user_email, true);
    
    -- Retourner les logs du bébé
    RETURN QUERY
    SELECT 
        l.id as log_id,
        l.timestamp as log_timestamp,
        l.milk_quantity as log_milk_quantity,
        l.milk_type as log_milk_type,
        l.pipi as log_pipi,
        l.caca as log_caca,
        l.remarque as log_remarque,
        l.poids as log_poids,
        l.created_at as log_created_at
    FROM logs l
    WHERE l.baby_id = p_baby_id
    ORDER BY l.timestamp DESC;
END;
$$;

-- 6. Accorder toutes les permissions
GRANT EXECUTE ON FUNCTION check_room_access(text, text) TO anon;
GRANT EXECUTE ON FUNCTION check_room_access(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION join_room(text, text) TO anon;
GRANT EXECUTE ON FUNCTION join_room(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION get_room_complete_data(text, text) TO anon;
GRANT EXECUTE ON FUNCTION get_room_complete_data(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION get_room_babies(uuid, text) TO anon;
GRANT EXECUTE ON FUNCTION get_room_babies(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION get_baby_logs(uuid, text) TO anon;
GRANT EXECUTE ON FUNCTION get_baby_logs(uuid, text) TO authenticated;

-- 7. Vérifier que toutes les fonctions existent
SELECT 'Fonctions corrigées:' as info;
SELECT 
  routine_name, 
  routine_type,
  specific_name
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name IN ('check_room_access', 'join_room', 'get_room_complete_data', 'get_room_babies', 'get_baby_logs')
ORDER BY routine_name;
