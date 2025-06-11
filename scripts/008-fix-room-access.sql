-- Corriger les politiques RLS pour permettre l'accès aux rooms
-- Supprimer les anciennes politiques
DROP POLICY IF EXISTS "Users can view rooms they own or have access to" ON rooms;

-- Créer une nouvelle politique plus permissive pour la lecture
CREATE POLICY "Users can view rooms they own" ON rooms
  FOR SELECT USING (
    owner_email = current_setting('app.current_user_email', true)
    OR 
    current_setting('app.current_user_email', true) IS NOT NULL
  );

-- Créer une fonction pour vérifier l'accès à une room
CREATE OR REPLACE FUNCTION can_access_room(room_code text, user_email text)
RETURNS boolean AS $$
DECLARE
  room_exists boolean;
BEGIN
  -- Définir le contexte utilisateur
  PERFORM set_config('app.current_user_email', user_email, true);
  
  -- Vérifier si la room existe et si l'utilisateur peut y accéder
  SELECT EXISTS(
    SELECT 1 FROM rooms 
    WHERE code = room_code 
    AND owner_email = user_email
  ) INTO room_exists;
  
  RETURN room_exists;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer une fonction pour récupérer une room avec ses données
CREATE OR REPLACE FUNCTION get_room_with_data(room_code text, user_email text)
RETURNS TABLE(
  room_id uuid,
  room_code_out text,
  owner_email text,
  created_at timestamptz
) AS $$
BEGIN
  -- Définir le contexte utilisateur
  PERFORM set_config('app.current_user_email', user_email, true);
  
  -- Retourner les données de la room
  RETURN QUERY
  SELECT r.id, r.code, r.owner_email, r.created_at
  FROM rooms r
  WHERE r.code = room_code AND r.owner_email = user_email;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Accorder les permissions
GRANT EXECUTE ON FUNCTION can_access_room(text, text) TO anon;
GRANT EXECUTE ON FUNCTION can_access_room(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION get_room_with_data(text, text) TO anon;
GRANT EXECUTE ON FUNCTION get_room_with_data(text, text) TO authenticated;
