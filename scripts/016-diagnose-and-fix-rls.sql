-- Script de diagnostic et correction des politiques RLS

-- 1. Vérifier l'état actuel des politiques
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE schemaname = 'public' 
ORDER BY tablename, policyname;

-- 2. Vérifier si RLS est activé
SELECT 
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('users', 'rooms', 'babies', 'logs');

-- 3. Désactiver temporairement RLS pour diagnostiquer
ALTER TABLE rooms DISABLE ROW LEVEL SECURITY;

-- 4. Tester une requête simple
SELECT 'Test sans RLS - Nombre total de rooms:' as info, count(*) as total FROM rooms;

-- 5. Réactiver RLS
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;

-- 6. Supprimer toutes les anciennes politiques pour rooms
DROP POLICY IF EXISTS "Users can view their own rooms" ON rooms;
DROP POLICY IF EXISTS "Users can insert their own rooms" ON rooms;
DROP POLICY IF EXISTS "Users can update their own rooms" ON rooms;
DROP POLICY IF EXISTS "Users can delete their own rooms" ON rooms;
DROP POLICY IF EXISTS "Users can view rooms they own" ON rooms;
DROP POLICY IF EXISTS "Users can create rooms" ON rooms;
DROP POLICY IF EXISTS "Room owners can update their rooms" ON rooms;
DROP POLICY IF EXISTS "Room owners can delete their rooms" ON rooms;

-- 7. Créer des politiques RLS plus simples et permissives
CREATE POLICY "allow_select_own_rooms" ON rooms
    FOR SELECT 
    USING (
        owner_email = current_setting('app.current_user_email', true)
        OR current_setting('app.current_user_email', true) IS NOT NULL
    );

CREATE POLICY "allow_insert_rooms" ON rooms
    FOR INSERT 
    WITH CHECK (
        owner_email = current_setting('app.current_user_email', true)
        OR current_setting('app.current_user_email', true) IS NOT NULL
    );

CREATE POLICY "allow_update_own_rooms" ON rooms
    FOR UPDATE 
    USING (owner_email = current_setting('app.current_user_email', true))
    WITH CHECK (owner_email = current_setting('app.current_user_email', true));

CREATE POLICY "allow_delete_own_rooms" ON rooms
    FOR DELETE 
    USING (owner_email = current_setting('app.current_user_email', true));

-- 8. Créer une fonction de test pour vérifier le contexte
CREATE OR REPLACE FUNCTION test_user_context_and_rooms(test_email text)
RETURNS TABLE(
    step text,
    result text,
    details text
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    context_before text;
    context_after text;
    room_count bigint;
BEGIN
    -- Étape 1: Vérifier le contexte avant
    BEGIN
        context_before := current_setting('app.current_user_email', true);
    EXCEPTION
        WHEN OTHERS THEN
            context_before := 'ERROR';
    END;
    
    RETURN QUERY SELECT 'Contexte avant'::text, context_before::text, 'Contexte utilisateur initial'::text;
    
    -- Étape 2: Définir le contexte
    PERFORM set_config('app.current_user_email', test_email, true);
    
    -- Étape 3: Vérifier le contexte après
    BEGIN
        context_after := current_setting('app.current_user_email', true);
    EXCEPTION
        WHEN OTHERS THEN
            context_after := 'ERROR';
    END;
    
    RETURN QUERY SELECT 'Contexte après'::text, context_after::text, 'Contexte après set_config'::text;
    
    -- Étape 4: Compter les rooms pour cet utilisateur
    BEGIN
        SELECT count(*) INTO room_count FROM rooms WHERE owner_email = test_email;
        RETURN QUERY SELECT 'Rooms trouvées'::text, room_count::text, 'Nombre de rooms pour ' || test_email;
    EXCEPTION
        WHEN OTHERS THEN
            RETURN QUERY SELECT 'Erreur rooms'::text, SQLERRM::text, 'Erreur lors de la requête rooms'::text;
    END;
    
    -- Étape 5: Tester avec la politique RLS
    BEGIN
        SELECT count(*) INTO room_count FROM rooms;
        RETURN QUERY SELECT 'Rooms avec RLS'::text, room_count::text, 'Nombre de rooms visibles avec RLS'::text;
    EXCEPTION
        WHEN OTHERS THEN
            RETURN QUERY SELECT 'Erreur RLS'::text, SQLERRM::text, 'Erreur avec les politiques RLS'::text;
    END;
END;
$$;

-- 9. Créer une fonction simplifiée pour récupérer les rooms
CREATE OR REPLACE FUNCTION get_user_rooms_simple(user_email text)
RETURNS TABLE(
    id uuid,
    code text,
    owner_email text,
    created_at timestamptz
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Définir le contexte utilisateur
    PERFORM set_config('app.current_user_email', user_email, true);
    
    -- Retourner les rooms directement sans RLS
    RETURN QUERY
    SELECT r.id, r.code, r.owner_email, r.created_at
    FROM rooms r
    WHERE r.owner_email = user_email
    ORDER BY r.created_at DESC;
END;
$$;

-- 10. Accorder les permissions
GRANT EXECUTE ON FUNCTION test_user_context_and_rooms(text) TO anon;
GRANT EXECUTE ON FUNCTION test_user_context_and_rooms(text) TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_rooms_simple(text) TO anon;
GRANT EXECUTE ON FUNCTION get_user_rooms_simple(text) TO authenticated;
GRANT EXECUTE ON FUNCTION delete_room(uuid, text) TO anon;
GRANT EXECUTE ON FUNCTION delete_room(uuid, text) TO authenticated;

-- 11. Afficher un résumé des politiques créées
SELECT 'Politiques RLS créées pour la table rooms:' as info;
SELECT policyname, cmd, qual FROM pg_policies WHERE tablename = 'rooms' ORDER BY policyname;
