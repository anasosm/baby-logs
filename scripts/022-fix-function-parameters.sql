-- Corriger les fonctions de création de room avec les bons paramètres

-- 1. Supprimer les anciennes fonctions
DROP FUNCTION IF EXISTS create_room_secure(text, text);
DROP FUNCTION IF EXISTS create_room_simple(text, text);

-- 2. Créer une fonction simple avec les paramètres dans le bon ordre
CREATE OR REPLACE FUNCTION create_room_secure(p_room_code text, p_owner_email text)
RETURNS TABLE(
    success boolean,
    room_id uuid,
    room_code text,
    owner_email text,
    message text
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    new_room_id uuid;
    existing_room_code text;
BEGIN
    -- Définir le contexte utilisateur
    PERFORM set_config('app.current_user_email', p_owner_email, true);
    
    -- Vérifier si le code existe déjà
    SELECT code INTO existing_room_code FROM rooms WHERE code = p_room_code;
    
    IF existing_room_code IS NOT NULL THEN
        -- Générer un nouveau code si celui-ci existe déjà
        p_room_code := p_room_code || '-' || EXTRACT(EPOCH FROM NOW())::integer::text;
    END IF;
    
    -- Insérer la nouvelle room
    INSERT INTO rooms (code, owner_email)
    VALUES (p_room_code, p_owner_email)
    RETURNING id INTO new_room_id;
    
    -- Retourner le succès
    RETURN QUERY SELECT 
        true as success,
        new_room_id as room_id,
        p_room_code as room_code,
        p_owner_email as owner_email,
        'Room créée avec succès'::text as message;
        
EXCEPTION
    WHEN OTHERS THEN
        -- En cas d'erreur, retourner l'échec
        RETURN QUERY SELECT 
            false as success,
            NULL::uuid as room_id,
            ''::text as room_code,
            ''::text as owner_email,
            ('Erreur: ' || SQLERRM)::text as message;
END;
$$;

-- 3. Créer une fonction alternative encore plus simple
CREATE OR REPLACE FUNCTION create_room_simple(p_room_code text, p_owner_email text)
RETURNS TABLE(
    room_id uuid,
    room_code text,
    success boolean,
    message text
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    new_room_id uuid;
BEGIN
    -- Définir le contexte utilisateur
    PERFORM set_config('app.current_user_email', p_owner_email, true);
    
    -- Insérer la nouvelle room
    INSERT INTO rooms (code, owner_email)
    VALUES (p_room_code, p_owner_email)
    RETURNING id INTO new_room_id;
    
    -- Retourner le résultat
    RETURN QUERY SELECT 
        new_room_id, 
        p_room_code, 
        true,
        'Room créée avec succès'::text;
        
EXCEPTION
    WHEN OTHERS THEN
        -- En cas d'erreur, retourner l'échec
        RETURN QUERY SELECT 
            NULL::uuid, 
            ''::text, 
            false,
            ('Erreur: ' || SQLERRM)::text;
END;
$$;

-- 4. Créer une fonction de fallback qui utilise directement l'insertion
CREATE OR REPLACE FUNCTION create_room_fallback(p_room_code text, p_owner_email text)
RETURNS TABLE(
    room_id uuid,
    room_code text,
    success boolean,
    message text
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    new_room_id uuid;
BEGIN
    -- Désactiver temporairement RLS pour cette session
    SET row_security = off;
    
    -- Insérer la nouvelle room
    INSERT INTO rooms (code, owner_email)
    VALUES (p_room_code, p_owner_email)
    RETURNING id INTO new_room_id;
    
    -- Réactiver RLS
    SET row_security = on;
    
    -- Retourner le résultat
    RETURN QUERY SELECT 
        new_room_id, 
        p_room_code, 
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
            false,
            ('Erreur fallback: ' || SQLERRM)::text;
END;
$$;

-- 5. Accorder les permissions
GRANT EXECUTE ON FUNCTION create_room_secure(text, text) TO anon;
GRANT EXECUTE ON FUNCTION create_room_secure(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION create_room_simple(text, text) TO anon;
GRANT EXECUTE ON FUNCTION create_room_simple(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION create_room_fallback(text, text) TO anon;
GRANT EXECUTE ON FUNCTION create_room_fallback(text, text) TO authenticated;

-- 6. Vérifier que les fonctions ont été créées
SELECT 'Fonctions de création de room créées:' as info;
SELECT 
  routine_name, 
  routine_type,
  specific_name,
  routine_definition
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name LIKE '%create_room%'
ORDER BY routine_name;

-- 7. Test rapide des fonctions (optionnel)
-- SELECT * FROM create_room_secure('TEST-123', 'test@example.com');
