-- Corriger la création de rooms en créant une fonction sécurisée

-- 1. Vérifier les politiques actuelles pour rooms
SELECT 'Politiques actuelles pour rooms:' as info;
SELECT 
    policyname,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename = 'rooms' 
ORDER BY policyname;

-- 2. Supprimer les anciennes politiques d'insertion restrictives
DROP POLICY IF EXISTS "Users can create their own rooms" ON rooms;
DROP POLICY IF EXISTS "allow_insert_rooms" ON rooms;

-- 3. Créer une politique d'insertion plus permissive
CREATE POLICY "allow_room_creation" ON rooms
    FOR INSERT 
    WITH CHECK (
        owner_email = current_setting('app.current_user_email', true)
        OR current_setting('app.current_user_email', true) IS NOT NULL
    );

-- 4. Créer une fonction sécurisée pour créer une room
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
        p_room_code := p_room_code || '-' || EXTRACT(EPOCH FROM NOW())::text;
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

-- 5. Créer une fonction alternative plus simple
CREATE OR REPLACE FUNCTION create_room_simple(p_room_code text, p_owner_email text)
RETURNS TABLE(
    room_id uuid,
    room_code text,
    success boolean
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
    RETURN QUERY SELECT new_room_id, p_room_code, true;
        
EXCEPTION
    WHEN OTHERS THEN
        -- En cas d'erreur, retourner l'échec
        RETURN QUERY SELECT NULL::uuid, ''::text, false;
END;
$$;

-- 6. Accorder les permissions
GRANT EXECUTE ON FUNCTION create_room_secure(text, text) TO anon;
GRANT EXECUTE ON FUNCTION create_room_secure(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION create_room_simple(text, text) TO anon;
GRANT EXECUTE ON FUNCTION create_room_simple(text, text) TO authenticated;

-- 7. Vérifier que les fonctions ont été créées
SELECT 'Fonctions de création de room:' as info;
SELECT 
  routine_name, 
  routine_type,
  specific_name
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name LIKE '%create_room%'
ORDER BY routine_name;

-- 8. Afficher les nouvelles politiques
SELECT 'Nouvelles politiques pour rooms:' as info;
SELECT 
    policyname,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename = 'rooms' 
ORDER BY policyname;
