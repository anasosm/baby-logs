-- Corriger les politiques RLS pour permettre l'insertion de bébés

-- Supprimer les anciennes politiques pour babies
DROP POLICY IF EXISTS "Users can view babies in their rooms" ON babies;
DROP POLICY IF EXISTS "Users can create babies in their rooms" ON babies;
DROP POLICY IF EXISTS "Users can update babies in their rooms" ON babies;
DROP POLICY IF EXISTS "Users can delete babies in their rooms" ON babies;

-- Créer des politiques plus permissives pour babies
CREATE POLICY "Users can view babies in their rooms" ON babies
  FOR SELECT USING (
    room_id IN (
      SELECT id FROM rooms WHERE owner_email = current_setting('app.current_user_email', true)
    )
  );

CREATE POLICY "Users can create babies in their rooms" ON babies
  FOR INSERT WITH CHECK (
    room_id IN (
      SELECT id FROM rooms WHERE owner_email = current_setting('app.current_user_email', true)
    )
  );

CREATE POLICY "Users can update babies in their rooms" ON babies
  FOR UPDATE USING (
    room_id IN (
      SELECT id FROM rooms WHERE owner_email = current_setting('app.current_user_email', true)
    )
  );

CREATE POLICY "Users can delete babies in their rooms" ON babies
  FOR DELETE USING (
    room_id IN (
      SELECT id FROM rooms WHERE owner_email = current_setting('app.current_user_email', true)
    )
  );

-- Supprimer les anciennes politiques pour logs
DROP POLICY IF EXISTS "Users can view logs for babies in their rooms" ON logs;
DROP POLICY IF EXISTS "Users can create logs for babies in their rooms" ON logs;
DROP POLICY IF EXISTS "Users can update logs for babies in their rooms" ON logs;
DROP POLICY IF EXISTS "Users can delete logs for babies in their rooms" ON logs;

-- Créer des politiques plus permissives pour logs
CREATE POLICY "Users can view logs for babies in their rooms" ON logs
  FOR SELECT USING (
    baby_id IN (
      SELECT b.id FROM babies b
      JOIN rooms r ON b.room_id = r.id
      WHERE r.owner_email = current_setting('app.current_user_email', true)
    )
  );

CREATE POLICY "Users can create logs for babies in their rooms" ON logs
  FOR INSERT WITH CHECK (
    baby_id IN (
      SELECT b.id FROM babies b
      JOIN rooms r ON b.room_id = r.id
      WHERE r.owner_email = current_setting('app.current_user_email', true)
    )
  );

CREATE POLICY "Users can update logs for babies in their rooms" ON logs
  FOR UPDATE USING (
    baby_id IN (
      SELECT b.id FROM babies b
      JOIN rooms r ON b.room_id = r.id
      WHERE r.owner_email = current_setting('app.current_user_email', true)
    )
  );

CREATE POLICY "Users can delete logs for babies in their rooms" ON logs
  FOR DELETE USING (
    baby_id IN (
      SELECT b.id FROM babies b
      JOIN rooms r ON b.room_id = r.id
      WHERE r.owner_email = current_setting('app.current_user_email', true)
    )
  );

-- Créer une fonction pour vérifier le contexte utilisateur
CREATE OR REPLACE FUNCTION get_current_user_context()
RETURNS text AS $$
BEGIN
  RETURN current_setting('app.current_user_email', true);
EXCEPTION
  WHEN OTHERS THEN
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer une fonction pour insérer un bébé avec gestion du contexte
CREATE OR REPLACE FUNCTION insert_baby_with_context(
  p_room_id uuid,
  p_name text,
  p_user_email text
)
RETURNS TABLE(baby_id uuid, baby_name text) AS $$
DECLARE
  new_baby_id uuid;
  room_owner text;
BEGIN
  -- Vérifier que l'utilisateur est propriétaire de la room
  SELECT owner_email INTO room_owner FROM rooms WHERE id = p_room_id;
  
  IF room_owner IS NULL THEN
    RAISE EXCEPTION 'Room not found';
  END IF;
  
  IF room_owner != p_user_email THEN
    RAISE EXCEPTION 'User is not owner of this room';
  END IF;
  
  -- Définir le contexte utilisateur
  PERFORM set_config('app.current_user_email', p_user_email, true);
  
  -- Insérer le bébé
  INSERT INTO babies (room_id, name)
  VALUES (p_room_id, p_name)
  RETURNING id INTO new_baby_id;
  
  RETURN QUERY SELECT new_baby_id, p_name;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer une fonction pour insérer un log avec gestion du contexte
CREATE OR REPLACE FUNCTION insert_log_with_context(
  p_baby_id uuid,
  p_timestamp timestamptz,
  p_milk_quantity integer,
  p_milk_type text,
  p_pipi boolean,
  p_caca boolean,
  p_remarque text,
  p_poids integer,
  p_user_email text
)
RETURNS TABLE(log_id uuid) AS $$
DECLARE
  new_log_id uuid;
  room_owner text;
BEGIN
  -- Vérifier que l'utilisateur est propriétaire de la room du bébé
  SELECT r.owner_email INTO room_owner
  FROM babies b
  JOIN rooms r ON b.room_id = r.id
  WHERE b.id = p_baby_id;
  
  IF room_owner IS NULL THEN
    RAISE EXCEPTION 'Baby or room not found';
  END IF;
  
  IF room_owner != p_user_email THEN
    RAISE EXCEPTION 'User is not owner of this room';
  END IF;
  
  -- Définir le contexte utilisateur
  PERFORM set_config('app.current_user_email', p_user_email, true);
  
  -- Insérer le log
  INSERT INTO logs (baby_id, timestamp, milk_quantity, milk_type, pipi, caca, remarque, poids)
  VALUES (p_baby_id, p_timestamp, p_milk_quantity, p_milk_type, p_pipi, p_caca, p_remarque, p_poids)
  RETURNING id INTO new_log_id;
  
  RETURN QUERY SELECT new_log_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Accorder les permissions
GRANT EXECUTE ON FUNCTION get_current_user_context() TO anon;
GRANT EXECUTE ON FUNCTION get_current_user_context() TO authenticated;
GRANT EXECUTE ON FUNCTION insert_baby_with_context(uuid, text, text) TO anon;
GRANT EXECUTE ON FUNCTION insert_baby_with_context(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION insert_log_with_context(uuid, timestamptz, integer, text, boolean, boolean, text, integer, text) TO anon;
GRANT EXECUTE ON FUNCTION insert_log_with_context(uuid, timestamptz, integer, text, boolean, boolean, text, integer, text) TO authenticated;
