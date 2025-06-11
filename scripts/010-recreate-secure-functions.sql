-- Supprimer les anciennes fonctions
DROP FUNCTION IF EXISTS create_baby_secure(uuid, text, date, decimal, text);
DROP FUNCTION IF EXISTS create_log_secure(uuid, timestamptz, integer, text, boolean, boolean, text, integer, text);
DROP FUNCTION IF EXISTS update_baby_secure(uuid, text, date, decimal, text);

-- Recréer la fonction create_baby_secure
CREATE OR REPLACE FUNCTION create_baby_secure(
  p_room_id uuid,
  p_name text,
  p_date_naissance date DEFAULT NULL,
  p_semaines_gestation decimal(3,1) DEFAULT NULL,
  p_user_email text DEFAULT NULL
)
RETURNS TABLE(baby_id uuid, baby_name text, room_id uuid) AS $$
DECLARE
  room_owner text;
  new_baby_id uuid;
  user_email_to_use text;
BEGIN
  -- Utiliser l'email fourni ou essayer de le récupérer du contexte
  user_email_to_use := COALESCE(p_user_email, current_setting('app.current_user_email', true));
  
  -- Vérifier si l'utilisateur est propriétaire de la room
  SELECT owner_email INTO room_owner FROM rooms WHERE id = p_room_id;
  
  IF room_owner IS NULL THEN
    RAISE EXCEPTION 'Room not found with ID: %', p_room_id;
  END IF;
  
  IF room_owner != user_email_to_use THEN
    RAISE EXCEPTION 'User % is not owner of room (owner is %)', user_email_to_use, room_owner;
  END IF;
  
  -- Définir le contexte utilisateur
  PERFORM set_config('app.current_user_email', room_owner, true);
  
  -- Insérer le nouveau bébé
  INSERT INTO babies (room_id, name, date_naissance, semaines_gestation)
  VALUES (p_room_id, p_name, p_date_naissance, p_semaines_gestation)
  RETURNING id INTO new_baby_id;
  
  -- Retourner les informations du bébé
  RETURN QUERY SELECT new_baby_id, p_name, p_room_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recréer la fonction create_log_secure
CREATE OR REPLACE FUNCTION create_log_secure(
  p_baby_id uuid, 
  p_timestamp timestamptz, 
  p_milk_quantity integer, 
  p_milk_type text, 
  p_pipi boolean, 
  p_caca boolean, 
  p_remarque text, 
  p_poids integer,
  p_user_email text DEFAULT NULL
)
RETURNS TABLE(log_id uuid) AS $$
DECLARE
  room_owner text;
  new_log_id uuid;
  user_email_to_use text;
BEGIN
  -- Utiliser l'email fourni ou essayer de le récupérer du contexte
  user_email_to_use := COALESCE(p_user_email, current_setting('app.current_user_email', true));
  
  -- Trouver le propriétaire de la room via le bébé
  SELECT r.owner_email 
  INTO room_owner 
  FROM babies b
  JOIN rooms r ON b.room_id = r.id
  WHERE b.id = p_baby_id;
  
  IF room_owner IS NULL THEN
    RAISE EXCEPTION 'Baby or room not found with baby ID: %', p_baby_id;
  END IF;
  
  IF room_owner != user_email_to_use THEN
    RAISE EXCEPTION 'User % is not owner of room (owner is %)', user_email_to_use, room_owner;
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

-- Recréer la fonction update_baby_secure
CREATE OR REPLACE FUNCTION update_baby_secure(
  p_baby_id uuid,
  p_name text,
  p_date_naissance date DEFAULT NULL,
  p_semaines_gestation decimal(3,1) DEFAULT NULL,
  p_user_email text DEFAULT NULL
)
RETURNS boolean AS $$
DECLARE
  room_owner text;
  user_email_to_use text;
BEGIN
  -- Utiliser l'email fourni ou essayer de le récupérer du contexte
  user_email_to_use := COALESCE(p_user_email, current_setting('app.current_user_email', true));
  
  -- Trouver le propriétaire de la room via le bébé
  SELECT r.owner_email 
  INTO room_owner 
  FROM babies b
  JOIN rooms r ON b.room_id = r.id
  WHERE b.id = p_baby_id;
  
  IF room_owner IS NULL THEN
    RAISE EXCEPTION 'Baby or room not found with baby ID: %', p_baby_id;
  END IF;
  
  IF room_owner != user_email_to_use THEN
    RAISE EXCEPTION 'User % is not owner of room (owner is %)', user_email_to_use, room_owner;
  END IF;
  
  -- Définir le contexte utilisateur
  PERFORM set_config('app.current_user_email', room_owner, true);
  
  -- Mettre à jour le bébé
  UPDATE babies 
  SET name = p_name, 
      date_naissance = p_date_naissance, 
      semaines_gestation = p_semaines_gestation
  WHERE id = p_baby_id;
  
  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Accorder les permissions
GRANT EXECUTE ON FUNCTION create_baby_secure(uuid, text, date, decimal, text) TO anon;
GRANT EXECUTE ON FUNCTION create_baby_secure(uuid, text, date, decimal, text) TO authenticated;
GRANT EXECUTE ON FUNCTION create_log_secure(uuid, timestamptz, integer, text, boolean, boolean, text, integer, text) TO anon;
GRANT EXECUTE ON FUNCTION create_log_secure(uuid, timestamptz, integer, text, boolean, boolean, text, integer, text) TO authenticated;
GRANT EXECUTE ON FUNCTION update_baby_secure(uuid, text, date, decimal, text) TO anon;
GRANT EXECUTE ON FUNCTION update_baby_secure(uuid, text, date, decimal, text) TO authenticated;

-- Vérifier que les fonctions existent
SELECT 
  routine_name, 
  routine_type,
  specific_name
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name LIKE '%secure%'
ORDER BY routine_name;
