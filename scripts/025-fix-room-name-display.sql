-- Corriger l'affichage du nom des rooms dans get_room_complete_data

-- 1. Mettre à jour la fonction get_room_complete_data pour inclure le nom correct
DROP FUNCTION IF EXISTS get_room_complete_data(text, text);

CREATE OR REPLACE FUNCTION get_room_complete_data(p_room_code text, p_user_email text)
RETURNS TABLE(
    -- Room data
    room_id uuid,
    room_code_out text,
    room_name text,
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
        COALESCE(r.name, 'Room ' || r.code) as room_name,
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

-- 2. Mettre à jour la fonction check_room_access pour retourner le nom
DROP FUNCTION IF EXISTS check_room_access(text, text);

CREATE OR REPLACE FUNCTION check_room_access(p_room_code text, p_user_email text)
RETURNS TABLE(
    has_access boolean,
    access_type text,
    room_id uuid,
    room_name text,
    owner_email text
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_room_id uuid;
    v_room_name text;
    v_owner_email text;
    v_access_type text;
BEGIN
    -- Définir le contexte utilisateur
    PERFORM set_config('app.current_user_email', p_user_email, true);
    
    -- Trouver la room avec des références qualifiées
    SELECT r.id, COALESCE(r.name, 'Room ' || r.code), r.owner_email 
    INTO v_room_id, v_room_name, v_owner_email
    FROM rooms r 
    WHERE r.code = p_room_code;
    
    IF v_room_id IS NULL THEN
        RETURN QUERY SELECT false, ''::text, NULL::uuid, ''::text, ''::text;
        RETURN;
    END IF;
    
    -- Vérifier si propriétaire
    IF v_owner_email = p_user_email THEN
        RETURN QUERY SELECT true, 'owner'::text, v_room_id, v_room_name, v_owner_email;
        RETURN;
    END IF;
    
    -- Vérifier l'accès partagé avec des références qualifiées
    SELECT ra.access_type INTO v_access_type
    FROM room_access ra 
    WHERE ra.room_id = v_room_id AND ra.user_email = p_user_email;
    
    IF v_access_type IS NOT NULL THEN
        RETURN QUERY SELECT true, v_access_type, v_room_id, v_room_name, v_owner_email;
    ELSE
        RETURN QUERY SELECT false, ''::text, v_room_id, v_room_name, v_owner_email;
    END IF;
END;
$$;

-- 3. Accorder les permissions
GRANT EXECUTE ON FUNCTION get_room_complete_data(text, text) TO anon;
GRANT EXECUTE ON FUNCTION get_room_complete_data(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION check_room_access(text, text) TO anon;
GRANT EXECUTE ON FUNCTION check_room_access(text, text) TO authenticated;

-- 4. Vérifier que les fonctions ont été mises à jour
SELECT 'Fonctions mises à jour pour afficher le nom des rooms:' as info;
SELECT 
  routine_name, 
  routine_type,
  specific_name
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name IN ('get_room_complete_data', 'check_room_access')
ORDER BY routine_name;
