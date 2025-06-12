-- Script pour permettre le partage de rooms entre utilisateurs

-- 1. Créer une table pour gérer les accès partagés aux rooms
CREATE TABLE IF NOT EXISTS room_access (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  user_email TEXT NOT NULL REFERENCES users(email) ON DELETE CASCADE,
  access_type TEXT NOT NULL DEFAULT 'viewer' CHECK (access_type IN ('owner', 'editor', 'viewer')),
  granted_by TEXT NOT NULL REFERENCES users(email),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(room_id, user_email)
);

-- 2. Créer des index pour les performances
CREATE INDEX IF NOT EXISTS idx_room_access_room_id ON room_access(room_id);
CREATE INDEX IF NOT EXISTS idx_room_access_user_email ON room_access(user_email);

-- 3. Activer RLS sur la nouvelle table
ALTER TABLE room_access ENABLE ROW LEVEL SECURITY;

-- 4. Créer des politiques pour room_access
CREATE POLICY "Users can view their room access" ON room_access
    FOR SELECT USING (
        user_email = current_setting('app.current_user_email', true)
        OR granted_by = current_setting('app.current_user_email', true)
    );

CREATE POLICY "Room owners can grant access" ON room_access
    FOR INSERT WITH CHECK (
        granted_by = current_setting('app.current_user_email', true)
        AND EXISTS (
            SELECT 1 FROM rooms 
            WHERE id = room_id 
            AND owner_email = current_setting('app.current_user_email', true)
        )
    );

-- 5. Supprimer les anciennes politiques restrictives pour rooms
DROP POLICY IF EXISTS "allow_select_own_rooms" ON rooms;
DROP POLICY IF EXISTS "allow_insert_rooms" ON rooms;
DROP POLICY IF EXISTS "allow_update_own_rooms" ON rooms;
DROP POLICY IF EXISTS "allow_delete_own_rooms" ON rooms;

-- 6. Créer de nouvelles politiques pour rooms qui permettent l'accès partagé
CREATE POLICY "Users can view accessible rooms" ON rooms
    FOR SELECT USING (
        -- Propriétaire de la room
        owner_email = current_setting('app.current_user_email', true)
        OR
        -- Utilisateur avec accès partagé
        id IN (
            SELECT room_id FROM room_access 
            WHERE user_email = current_setting('app.current_user_email', true)
        )
        OR
        -- Fallback pour les fonctions système
        current_setting('app.current_user_email', true) IS NOT NULL
    );

CREATE POLICY "Users can create their own rooms" ON rooms
    FOR INSERT WITH CHECK (
        owner_email = current_setting('app.current_user_email', true)
    );

CREATE POLICY "Room owners can update their rooms" ON rooms
    FOR UPDATE USING (
        owner_email = current_setting('app.current_user_email', true)
    );

CREATE POLICY "Room owners can delete their rooms" ON rooms
    FOR DELETE USING (
        owner_email = current_setting('app.current_user_email', true)
    );

-- 7. Mettre à jour les politiques pour babies (accès partagé)
DROP POLICY IF EXISTS "allow_all_babies_operations" ON babies;

CREATE POLICY "Users can access babies in accessible rooms" ON babies
    FOR ALL USING (
        room_id IN (
            SELECT id FROM rooms 
            WHERE owner_email = current_setting('app.current_user_email', true)
            OR id IN (
                SELECT room_id FROM room_access 
                WHERE user_email = current_setting('app.current_user_email', true)
            )
        )
    )
    WITH CHECK (
        room_id IN (
            SELECT id FROM rooms 
            WHERE owner_email = current_setting('app.current_user_email', true)
            OR id IN (
                SELECT room_id FROM room_access 
                WHERE user_email = current_setting('app.current_user_email', true)
                AND access_type IN ('owner', 'editor')
            )
        )
    );

-- 8. Mettre à jour les politiques pour logs (accès partagé)
DROP POLICY IF EXISTS "allow_all_logs_operations" ON logs;

CREATE POLICY "Users can access logs in accessible rooms" ON logs
    FOR ALL USING (
        baby_id IN (
            SELECT b.id FROM babies b
            JOIN rooms r ON b.room_id = r.id
            WHERE r.owner_email = current_setting('app.current_user_email', true)
            OR r.id IN (
                SELECT room_id FROM room_access 
                WHERE user_email = current_setting('app.current_user_email', true)
            )
        )
    )
    WITH CHECK (
        baby_id IN (
            SELECT b.id FROM babies b
            JOIN rooms r ON b.room_id = r.id
            WHERE r.owner_email = current_setting('app.current_user_email', true)
            OR r.id IN (
                SELECT room_id FROM room_access 
                WHERE user_email = current_setting('app.current_user_email', true)
                AND access_type IN ('owner', 'editor')
            )
        )
    );

-- 9. Fonction pour rejoindre une room (accès public)
CREATE OR REPLACE FUNCTION join_room(room_code text, user_email text)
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
    PERFORM set_config('app.current_user_email', user_email, true);
    
    -- Vérifier si la room existe
    SELECT id, owner_email INTO v_room_id, v_owner_email
    FROM rooms 
    WHERE code = room_code;
    
    IF v_room_id IS NULL THEN
        RETURN QUERY SELECT false, 'Room non trouvée'::text, NULL::uuid, ''::text, ''::text, ''::text;
        RETURN;
    END IF;
    
    -- Vérifier si l'utilisateur est déjà le propriétaire
    IF v_owner_email = user_email THEN
        RETURN QUERY SELECT true, 'Vous êtes le propriétaire de cette room'::text, v_room_id, room_code, v_owner_email, 'owner'::text;
        RETURN;
    END IF;
    
    -- Vérifier si l'utilisateur a déjà accès
    SELECT access_type INTO v_existing_access
    FROM room_access 
    WHERE room_id = v_room_id AND user_email = user_email;
    
    IF v_existing_access IS NOT NULL THEN
        RETURN QUERY SELECT true, 'Vous avez déjà accès à cette room'::text, v_room_id, room_code, v_owner_email, v_existing_access;
        RETURN;
    END IF;
    
    -- Accorder l'accès en tant que viewer
    INSERT INTO room_access (room_id, user_email, access_type, granted_by)
    VALUES (v_room_id, user_email, 'editor', v_owner_email);
    
    RETURN QUERY SELECT true, 'Accès accordé à la room'::text, v_room_id, room_code, v_owner_email, 'editor'::text;
END;
$$;

-- 10. Fonction pour obtenir les rooms accessibles par un utilisateur
CREATE OR REPLACE FUNCTION get_accessible_rooms(user_email text)
RETURNS TABLE(
    id uuid,
    code text,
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
    PERFORM set_config('app.current_user_email', user_email, true);
    
    -- Retourner toutes les rooms accessibles
    RETURN QUERY
    -- Rooms dont l'utilisateur est propriétaire
    SELECT r.id, r.code, r.owner_email, r.created_at, 'owner'::text as access_type, true as is_owner
    FROM rooms r
    WHERE r.owner_email = user_email
    
    UNION
    
    -- Rooms partagées avec l'utilisateur
    SELECT r.id, r.code, r.owner_email, r.created_at, ra.access_type, false as is_owner
    FROM rooms r
    JOIN room_access ra ON r.id = ra.room_id
    WHERE ra.user_email = user_email
    
    ORDER BY created_at DESC;
END;
$$;

-- 11. Fonction pour vérifier l'accès à une room
CREATE OR REPLACE FUNCTION check_room_access(room_code text, user_email text)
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
    PERFORM set_config('app.current_user_email', user_email, true);
    
    -- Trouver la room
    SELECT id, owner_email INTO v_room_id, v_owner_email
    FROM rooms 
    WHERE code = room_code;
    
    IF v_room_id IS NULL THEN
        RETURN QUERY SELECT false, ''::text, NULL::uuid, ''::text;
        RETURN;
    END IF;
    
    -- Vérifier si propriétaire
    IF v_owner_email = user_email THEN
        RETURN QUERY SELECT true, 'owner'::text, v_room_id, v_owner_email;
        RETURN;
    END IF;
    
    -- Vérifier l'accès partagé
    SELECT access_type INTO v_access_type
    FROM room_access 
    WHERE room_id = v_room_id AND user_email = user_email;
    
    IF v_access_type IS NOT NULL THEN
        RETURN QUERY SELECT true, v_access_type, v_room_id, v_owner_email;
    ELSE
        RETURN QUERY SELECT false, ''::text, v_room_id, v_owner_email;
    END IF;
END;
$$;

-- 12. Accorder les permissions
GRANT EXECUTE ON FUNCTION join_room(text, text) TO anon;
GRANT EXECUTE ON FUNCTION join_room(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION get_accessible_rooms(text) TO anon;
GRANT EXECUTE ON FUNCTION get_accessible_rooms(text) TO authenticated;
GRANT EXECUTE ON FUNCTION check_room_access(text, text) TO anon;
GRANT EXECUTE ON FUNCTION check_room_access(text, text) TO authenticated;

-- 13. Vérifier les nouvelles politiques
SELECT 'Nouvelles politiques créées pour le partage:' as info;
SELECT 
    tablename,
    policyname,
    cmd
FROM pg_policies 
WHERE schemaname = 'public' 
AND tablename IN ('rooms', 'babies', 'logs', 'room_access')
ORDER BY tablename, policyname;
