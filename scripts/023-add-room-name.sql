-- Ajouter un nom personnalisé aux rooms

-- 1. Ajouter la colonne name à la table rooms
ALTER TABLE rooms ADD COLUMN IF NOT EXISTS name TEXT;

-- 2. Mettre à jour les rooms existantes avec un nom par défaut basé sur le code
UPDATE rooms 
SET name = 'Room ' || code 
WHERE name IS NULL OR name = '';

-- 3. Modifier les fonctions de création pour inclure le nom
DROP FUNCTION IF EXISTS create_room_secure(text, text);
DROP FUNCTION IF EXISTS create_room_simple(text, text);
DROP FUNCTION IF EXISTS create_room_fallback(text, text);

-- 4. Créer une fonction sécurisée avec nom personnalisé
CREATE OR REPLACE FUNCTION create_room_secure(p_room_code text, p_owner_email text, p_room_name text DEFAULT NULL)
RETURNS TABLE(
    success boolean,
    room_id uuid,
    room_code text,
    room_name text,
    owner_email text,
    message text
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    new_room_id uuid;
    existing_room_code text;
    final_room_name text;
BEGIN
    -- Définir le contexte utilisateur
    PERFORM set_config('app.current_user_email', p_owner_email, true);
    
    -- Définir le nom de la room (par défaut basé sur le code)
    final_room_name := COALESCE(p_room_name, 'Room ' || p_room_code);
    
    -- Vérifier si le code existe déjà
    SELECT code INTO existing_room_code FROM rooms WHERE code = p_room_code;
    
    IF existing_room_code IS NOT NULL THEN
        -- Générer un nouveau code si celui-ci existe déjà
        p_room_code := p_room_code || '-' || EXTRACT(EPOCH FROM NOW())::integer::text;
        -- Mettre à jour le nom aussi
        final_room_name := COALESCE(p_room_name, 'Room ' || p_room_code);
    END IF;
    
    -- Insérer la nouvelle room
    INSERT INTO rooms (code, owner_email, name)
    VALUES (p_room_code, p_owner_email, final_room_name)
    RETURNING id INTO new_room_id;
    
    -- Retourner le succès
    RETURN QUERY SELECT 
        true as success,
        new_room_id as room_id,
        p_room_code as room_code,
        final_room_name as room_name,
        p_owner_email as owner_email,
        'Room créée avec succès'::text as message;
        
EXCEPTION
    WHEN OTHERS THEN
        -- En cas d'erreur, retourner l'échec
        RETURN QUERY SELECT 
            false as success,
            NULL::uuid as room_id,
            ''::text as room_code,
            ''::text as room_name,
            ''::text as owner_email,
            ('Erreur: ' || SQLERRM)::text as message;
END;
$$;

-- 5. Créer une fonction simple avec nom personnalisé
CREATE OR REPLACE FUNCTION create_room_simple(p_room_code text, p_owner_email text, p_room_name text DEFAULT NULL)
RETURNS TABLE(
    room_id uuid,
    room_code text,
    room_name text,
    success boolean,
    message text
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    new_room_id uuid;
    final_room_name text;
BEGIN
    -- Définir le contexte utilisateur
    PERFORM set_config('app.current_user_email', p_owner_email, true);
    
    -- Définir le nom de la room
    final_room_name := COALESCE(p_room_name, 'Room ' || p_room_code);
    
    -- Insérer la nouvelle room
    INSERT INTO rooms (code, owner_email, name)
    VALUES (p_room_code, p_owner_email, final_room_name)
    RETURNING id INTO new_room_id;
    
    -- Retourner le résultat
    RETURN QUERY SELECT 
        new_room_id, 
        p_room_code, 
        final_room_name,
        true,
        'Room créée avec succès'::text;
        
EXCEPTION
    WHEN OTHERS THEN
        -- En cas d'erreur, retourner l'échec
        RETURN QUERY SELECT 
            NULL::uuid, 
            ''::text, 
            ''::text,
            false,
            ('Erreur: ' || SQLERRM)::text;
END;
$$;

-- 6. Créer une fonction de fallback avec nom personnalisé
CREATE OR REPLACE FUNCTION create_room_fallback(p_room_code text, p_owner_email text, p_room_name text DEFAULT NULL)
RETURNS TABLE(
    room_id uuid,
    room_code text,
    room_name text,
    success boolean,
    message text
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    new_room_id uuid;
    final_room_name text;
BEGIN
    -- Désactiver temporairement RLS pour cette session
    SET row_security = off;
    
    -- Définir le nom de la room
    final_room_name := COALESCE(p_room_name, 'Room ' || p_room_code);
    
    -- Insérer la nouvelle room
    INSERT INTO rooms (code, owner_email, name)
    VALUES (p_room_code, p_owner_email, final_room_name)
    RETURNING id INTO new_room_id;
    
    -- Réactiver RLS
    SET row_security = on;
    
    -- Retourner le résultat
    RETURN QUERY SELECT 
        new_room_id, 
        p_room_code, 
        final_room_name,
        true,
        'Room créée avec succès (fallback)'::text;
        
EXCEPTION
    WHEN OTHERS THEN
        -- Réactiver RLS en cas d'erreur
        SET row_security = on;
        
        -- Retourner l'échec
        RETURN QUERY SELECT 
            NULL::uuid, 
            ''::text, 
            ''::text,
            false,
            ('Erreur fallback: ' || SQLERRM)::text;
END;
$$;

-- 7. Mettre à jour les fonctions existantes pour inclure le nom
DROP FUNCTION IF EXISTS get_accessible_rooms(text);

CREATE OR REPLACE FUNCTION get_accessible_rooms(p_user_email text)
RETURNS TABLE(
    id uuid,
    code text,
    name text,
    owner_email text,
    created_at timestamptz,
    access_type text,
    is_owner boolean
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Définir le contexte utilisateur
    PERFORM set_config('app.current_user_email', p_user_email, true);
    
    -- Retourner toutes les rooms accessibles
    RETURN QUERY
    -- Rooms dont l'utilisateur est propriétaire
    SELECT 
        r.id, 
        r.code, 
        COALESCE(r.name, 'Room ' || r.code) as name,
        r.owner_email, 
        r.created_at, 
        'owner'::text as access_type, 
        true as is_owner
    FROM rooms r
    WHERE r.owner_email = p_user_email
    
    UNION
    
    -- Rooms partagées avec l'utilisateur
    SELECT 
        r.id, 
        r.code, 
        COALESCE(r.name, 'Room ' || r.code) as name,
        r.owner_email, 
        r.created_at, 
        ra.access_type, 
        false as is_owner
    FROM rooms r
    JOIN room_access ra ON r.id = ra.room_id
    WHERE ra.user_email = p_user_email
    
    ORDER BY created_at DESC;
END;
$$;

-- 8. Créer une fonction pour mettre à jour le nom d'une room
CREATE OR REPLACE FUNCTION update_room_name(p_room_id uuid, p_new_name text, p_user_email text)
RETURNS TABLE(
    success boolean,
    message text
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    room_owner text;
BEGIN
    -- Vérifier que l'utilisateur est propriétaire de la room
    SELECT owner_email INTO room_owner FROM rooms WHERE id = p_room_id;
    
    IF room_owner IS NULL THEN
        RETURN QUERY SELECT false, 'Room non trouvée'::text;
        RETURN;
    END IF;
    
    IF room_owner != p_user_email THEN
        RETURN QUERY SELECT false, 'Vous n''êtes pas autorisé à modifier cette room'::text;
        RETURN;
    END IF;
    
    -- Définir le contexte utilisateur
    PERFORM set_config('app.current_user_email', p_user_email, true);
    
    -- Mettre à jour le nom de la room
    UPDATE rooms 
    SET name = p_new_name 
    WHERE id = p_room_id;
    
    -- Retourner le succès
    RETURN QUERY SELECT true, 'Nom de la room mis à jour avec succès'::text;
END;
$$;

-- 9. Accorder les permissions
GRANT EXECUTE ON FUNCTION create_room_secure(text, text, text) TO anon;
GRANT EXECUTE ON FUNCTION create_room_secure(text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION create_room_simple(text, text, text) TO anon;
GRANT EXECUTE ON FUNCTION create_room_simple(text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION create_room_fallback(text, text, text) TO anon;
GRANT EXECUTE ON FUNCTION create_room_fallback(text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION get_accessible_rooms(text) TO anon;
GRANT EXECUTE ON FUNCTION get_accessible_rooms(text) TO authenticated;
GRANT EXECUTE ON FUNCTION update_room_name(uuid, text, text) TO anon;
GRANT EXECUTE ON FUNCTION update_room_name(uuid, text, text) TO authenticated;

-- 10. Vérifier que les fonctions ont été créées
SELECT 'Fonctions mises à jour avec support du nom:' as info;
SELECT 
  routine_name, 
  routine_type,
  specific_name
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND (routine_name LIKE '%create_room%' OR routine_name LIKE '%update_room%' OR routine_name = 'get_accessible_rooms')
ORDER BY routine_name;
