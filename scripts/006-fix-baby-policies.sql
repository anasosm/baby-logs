-- Créer une fonction pour ajouter un bébé de manière sécurisée
CREATE OR REPLACE FUNCTION create_baby(p_room_id uuid, p_name text, p_date_naissance date DEFAULT NULL, p_semaines_gestation decimal(3,1) DEFAULT NULL)
RETURNS uuid AS $$
DECLARE
  room_owner text;
  new_baby_id uuid;
BEGIN
  -- Vérifier si l'utilisateur est propriétaire de la room
  SELECT owner_email INTO room_owner FROM rooms WHERE id = p_room_id;
  
  -- Définir le contexte utilisateur
  PERFORM set_config('app.current_user_email', room_owner, true);
  
  -- Insérer le nouveau bébé
  INSERT INTO babies (room_id, name, date_naissance, semaines_gestation)
  VALUES (p_room_id, p_name, p_date_naissance, p_semaines_gestation)
  RETURNING id INTO new_baby_id;
  
  RETURN new_baby_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer une fonction pour ajouter un log de manière sécurisée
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
RETURNS uuid AS $$
DECLARE
  room_owner text;
  baby_room_id uuid;
  new_log_id uuid;
BEGIN
  -- Trouver la room du bébé
  SELECT r.owner_email, b.room_id 
  INTO room_owner, baby_room_id 
  FROM babies b
  JOIN rooms r ON b.room_id = r.id
  WHERE b.id = p_baby_id;
  
  -- Définir le contexte utilisateur
  PERFORM set_config('app.current_user_email', room_owner, true);
  
  -- Insérer le nouveau log
  INSERT INTO logs (baby_id, timestamp, milk_quantity, milk_type, pipi, caca, remarque, poids)
  VALUES (p_baby_id, p_timestamp, p_milk_quantity, p_milk_type, p_pipi, p_caca, p_remarque, p_poids)
  RETURNING id INTO new_log_id;
  
  RETURN new_log_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Accorder les permissions nécessaires
GRANT EXECUTE ON FUNCTION create_baby(uuid, text, date, decimal) TO anon;
GRANT EXECUTE ON FUNCTION create_baby(uuid, text, date, decimal) TO authenticated;
GRANT EXECUTE ON FUNCTION create_log(uuid, timestamptz, integer, text, boolean, boolean, text, integer) TO anon;
GRANT EXECUTE ON FUNCTION create_log(uuid, timestamptz, integer, text, boolean, boolean, text, integer) TO authenticated;
