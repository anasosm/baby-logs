-- Vérifier et corriger l'accès aux rooms pour l'utilisateur connecté

-- Supprimer les anciennes politiques pour les rooms
DROP POLICY IF EXISTS "Users can view their own rooms" ON rooms;
DROP POLICY IF EXISTS "Users can insert their own rooms" ON rooms;
DROP POLICY IF EXISTS "Users can update their own rooms" ON rooms;
DROP POLICY IF EXISTS "Users can delete their own rooms" ON rooms;

-- Créer des politiques simples et claires pour les rooms
CREATE POLICY "Users can view their own rooms" ON rooms
    FOR SELECT USING (owner_email = current_setting('app.current_user_email', true));

CREATE POLICY "Users can insert their own rooms" ON rooms
    FOR INSERT WITH CHECK (owner_email = current_setting('app.current_user_email', true));

CREATE POLICY "Users can update their own rooms" ON rooms
    FOR UPDATE USING (owner_email = current_setting('app.current_user_email', true));

CREATE POLICY "Users can delete their own rooms" ON rooms
    FOR DELETE USING (owner_email = current_setting('app.current_user_email', true));

-- Vérifier que RLS est activé sur la table rooms
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;

-- Fonction pour déboguer l'accès aux rooms
CREATE OR REPLACE FUNCTION debug_rooms_access()
RETURNS TABLE(
    current_user_email text,
    rooms_count bigint,
    sample_room_codes text[]
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        current_setting('app.current_user_email', true) as current_user_email,
        COUNT(*) as rooms_count,
        ARRAY_AGG(code ORDER BY created_at DESC) as sample_room_codes
    FROM rooms 
    WHERE owner_email = current_setting('app.current_user_email', true);
END;
$$;
