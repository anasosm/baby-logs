-- Vérifier si le contexte utilisateur est correctement défini
CREATE OR REPLACE FUNCTION debug_user_context()
RETURNS text AS $$
BEGIN
  RETURN current_setting('app.current_user_email', true);
EXCEPTION
  WHEN OTHERS THEN
    RETURN 'non défini';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer une fonction pour créer une room de manière sécurisée
CREATE OR REPLACE FUNCTION create_room(room_code text, owner_email text)
RETURNS uuid AS $$
DECLARE
  new_room_id uuid;
BEGIN
  -- Définir le contexte utilisateur
  PERFORM set_config('app.current_user_email', owner_email, true);
  
  -- Insérer la nouvelle room
  INSERT INTO rooms (code, owner_email)
  VALUES (room_code, owner_email)
  RETURNING id INTO new_room_id;
  
  RETURN new_room_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Supprimer et recréer la politique d'insertion pour les rooms
DROP POLICY IF EXISTS "Users can create rooms" ON rooms;

CREATE POLICY "Users can create rooms" ON rooms
  FOR INSERT WITH CHECK (
    owner_email = current_setting('app.current_user_email', true)
    OR
    current_setting('app.current_user_email', true) = owner_email
  );

-- Accorder les permissions nécessaires
GRANT EXECUTE ON FUNCTION create_room(text, text) TO anon;
GRANT EXECUTE ON FUNCTION create_room(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION debug_user_context() TO anon;
GRANT EXECUTE ON FUNCTION debug_user_context() TO authenticated;
