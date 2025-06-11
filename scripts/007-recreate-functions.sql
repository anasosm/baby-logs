-- Supprimer les anciennes fonctions si elles existent
DROP FUNCTION IF EXISTS create_room(text, text);
DROP FUNCTION IF EXISTS create_baby(uuid, text, date, decimal);
DROP FUNCTION IF EXISTS create_log(uuid, timestamptz, integer, text, boolean, boolean, text, integer);

-- Recréer la fonction create_room avec les bons types
CREATE OR REPLACE FUNCTION create_room(p_room_code text, p_owner_email text)
RETURNS TABLE(room_id uuid, room_code text) AS $$
DECLARE
  new_room_id uuid;
BEGIN
  -- Définir le contexte utilisateur
  PERFORM set_config('app.current_user_email', p_owner_email, true);
  
  -- Insérer la nouvelle room
  INSERT INTO rooms (code, owner_email)
  VALUES (p_room_code, p_owner_email)
  RETURNING id INTO new_room_id;
  
  -- Retourner les informations de la room
  RETURN QUERY SELECT new_room_id, p_room_code;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recréer la fonction create_baby
CREATE OR REPLACE FUNCTION create_baby(p_room_id uuid, p_name text, p_date_naissance date DEFAULT NULL, p_semaines_gestation decimal(3,1) DEFAULT NULL)
RETURNS TABLE(baby_id uuid, baby_name text) AS $$
DECLARE
  room_owner text;
  new_baby_id uuid;
BEGIN
  -- Vérifier si l'utilisateur est propriétaire de la room
  SELECT owner_email INTO room_owner FROM rooms WHERE id = p_room_id;
  
  IF room_owner IS NULL THEN
    RAISE EXCEPTION 'Room not found';
  END IF;
  
  -- Définir le contexte utilisateur
  PERFORM set_config('app.current_user_email', room_owner, true);
  
  -- Insérer le nouveau bébé
  INSERT INTO babies (room_id, name, date_naissance, semaines_gestation)
  VALUES (p_room_id, p_name, p_date_naissance, p_semaines_gestation)
  RETURNING id INTO new_baby_id;
  
  -- Retourner les informations du bébé
  RETURN QUERY SELECT new_baby_id, p_name;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recréer la fonction create_log
CREATE OR REPLACE FUNCTION create_log(
  p_baby_id uuid, 
  p_timestamp timestamptz, 
  p_milk_quantity integer, 
  p_milk_type text, 
  p_pipi boolean, 
  p_caca boolean, 
  p_remarque text, 
  p_poids integer
)
RETURNS TABLE(log_id uuid) AS $$
DECLARE
  room_owner text;
  new_log_id uuid;
BEGIN
  -- Trouver le propriétaire de la room via le bébé
  SELECT r.owner_email 
  INTO room_owner 
  FROM babies b
  JOIN rooms r ON b.room_id = r.id
  WHERE b.id = p_baby_id;
  
  IF room_owner IS NULL THEN
    RAISE EXCEPTION 'Baby or room not found';
  END IF;
  
  -- Définir le contexte utilisateur
  PERFORM set_config('app.current_user_email', room_owner, true);
  
  -- Insérer le nouveau log
  INSERT INTO logs (baby_id, timestamp, milk_quantity, milk_type, pipi, caca, remarque, poids)
  VALUES (p_baby_id, p_timestamp, p_milk_quantity, p_milk_type, p_pipi, p_caca, p_remarque, p_poids)
  RETURNING id INTO new_log_id;
  
  -- Retourner l'ID du log
  RETURN QUERY SELECT new_log_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Accorder les permissions
GRANT EXECUTE ON FUNCTION create_room(text, text) TO anon;
GRANT EXECUTE ON FUNCTION create_room(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION create_baby(uuid, text, date, decimal) TO anon;
GRANT EXECUTE ON FUNCTION create_baby(uuid, text, date, decimal) TO authenticated;
GRANT EXECUTE ON FUNCTION create_log(uuid, timestamptz, integer, text, boolean, boolean, text, integer) TO anon;
GRANT EXECUTE ON FUNCTION create_log(uuid, timestamptz, integer, text, boolean, boolean, text, integer) TO authenticated;
