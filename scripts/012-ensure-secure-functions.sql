-- S'assurer que toutes les fonctions sécurisées existent et fonctionnent

-- Supprimer les anciennes fonctions si elles existent
DROP FUNCTION IF EXISTS insert_baby_with_context(uuid, text, text);
DROP FUNCTION IF EXISTS insert_log_with_context(uuid, timestamptz, integer, text, boolean, boolean, text, integer, text);
DROP FUNCTION IF EXISTS create_baby_secure(uuid, text, date, decimal, text);
DROP FUNCTION IF EXISTS create_log_secure(uuid, timestamptz, integer, text, boolean, boolean, text, integer, text);

-- Créer une fonction simple et robuste pour créer un bébé
CREATE OR REPLACE FUNCTION create_baby_simple(
  p_room_id uuid,
  p_name text,
  p_user_email text
)
RETURNS TABLE(baby_id uuid, baby_name text, success boolean) AS $$
DECLARE
  room_owner text;
  new_baby_id uuid;
BEGIN
  -- Vérifier que l'utilisateur est propriétaire de la room
  SELECT owner_email INTO room_owner FROM rooms WHERE id = p_room_id;
  
  IF room_owner IS NULL THEN
    RETURN QUERY SELECT NULL::uuid, ''::text, false::boolean;
    RETURN;
  END IF;
  
  IF room_owner != p_user_email THEN
    RETURN QUERY SELECT NULL::uuid, ''::text, false::boolean;
    RETURN;
  END IF;
  
  -- Définir le contexte utilisateur
  PERFORM set_config('app.current_user_email', p_user_email, true);
  
  -- Insérer le bébé
  INSERT INTO babies (room_id, name)
  VALUES (p_room_id, p_name)
  RETURNING id INTO new_baby_id;
  
  -- Retourner le résultat
  RETURN QUERY SELECT new_baby_id, p_name, true::boolean;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer une fonction simple et robuste pour créer un log
CREATE OR REPLACE FUNCTION create_log_simple(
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
RETURNS TABLE(log_id uuid, success boolean) AS $$
DECLARE
  room_owner text;
  new_log_id uuid;
BEGIN
  -- Vérifier que l'utilisateur est propriétaire de la room du bébé
  SELECT r.owner_email INTO room_owner
  FROM babies b
  JOIN rooms r ON b.room_id = r.id
  WHERE b.id = p_baby_id;
  
  IF room_owner IS NULL THEN
    RETURN QUERY SELECT NULL::uuid, false::boolean;
    RETURN;
  END IF;
  
  IF room_owner != p_user_email THEN
    RETURN QUERY SELECT NULL::uuid, false::boolean;
    RETURN;
  END IF;
  
  -- Définir le contexte utilisateur
  PERFORM set_config('app.current_user_email', p_user_email, true);
  
  -- Insérer le log
  INSERT INTO logs (baby_id, timestamp, milk_quantity, milk_type, pipi, caca, remarque, poids)
  VALUES (p_baby_id, p_timestamp, p_milk_quantity, p_milk_type, p_pipi, p_caca, p_remarque, p_poids)
  RETURNING id INTO new_log_id;
  
  -- Retourner le résultat
  RETURN QUERY SELECT new_log_id, true::boolean;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer une fonction pour mettre à jour un bébé
CREATE OR REPLACE FUNCTION update_baby_simple(
  p_baby_id uuid,
  p_name text,
  p_date_naissance date,
  p_semaines_gestation decimal(3,1),
  p_user_email text
)
RETURNS boolean AS $$
DECLARE
  room_owner text;
BEGIN
  -- Vérifier que l'utilisateur est propriétaire de la room du bébé
  SELECT r.owner_email INTO room_owner
  FROM babies b
  JOIN rooms r ON b.room_id = r.id
  WHERE b.id = p_baby_id;
  
  IF room_owner IS NULL OR room_owner != p_user_email THEN
    RETURN false;
  END IF;
  
  -- Définir le contexte utilisateur
  PERFORM set_config('app.current_user_email', p_user_email, true);
  
  -- Mettre à jour le bébé
  UPDATE babies 
  SET name = p_name, 
      date_naissance = p_date_naissance, 
      semaines_gestation = p_semaines_gestation
  WHERE id = p_baby_id;
  
  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer une fonction pour mettre à jour un log
CREATE OR REPLACE FUNCTION update_log_simple(
  p_log_id uuid,
  p_timestamp timestamptz,
  p_milk_quantity integer,
  p_milk_type text,
  p_pipi boolean,
  p_caca boolean,
  p_remarque text,
  p_poids integer,
  p_user_email text
)
RETURNS boolean AS $$
DECLARE
  room_owner text;
BEGIN
  -- Vérifier que l'utilisateur est propriétaire de la room du log
  SELECT r.owner_email INTO room_owner
  FROM logs l
  JOIN babies b ON l.baby_id = b.id
  JOIN rooms r ON b.room_id = r.id
  WHERE l.id = p_log_id;
  
  IF room_owner IS NULL OR room_owner != p_user_email THEN
    RETURN false;
  END IF;
  
  -- Définir le contexte utilisateur
  PERFORM set_config('app.current_user_email', p_user_email, true);
  
  -- Mettre à jour le log
  UPDATE logs 
  SET timestamp = p_timestamp,
      milk_quantity = p_milk_quantity,
      milk_type = p_milk_type,
      pipi = p_pipi,
      caca = p_caca,
      remarque = p_remarque,
      poids = p_poids
  WHERE id = p_log_id;
  
  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer une fonction pour supprimer un bébé
CREATE OR REPLACE FUNCTION delete_baby_simple(
  p_baby_id uuid,
  p_user_email text
)
RETURNS boolean AS $$
DECLARE
  room_owner text;
BEGIN
  -- Vérifier que l'utilisateur est propriétaire de la room du bébé
  SELECT r.owner_email INTO room_owner
  FROM babies b
  JOIN rooms r ON b.room_id = r.id
  WHERE b.id = p_baby_id;
  
  IF room_owner IS NULL OR room_owner != p_user_email THEN
    RETURN false;
  END IF;
  
  -- Définir le contexte utilisateur
  PERFORM set_config('app.current_user_email', p_user_email, true);
  
  -- Supprimer le bébé (les logs seront supprimés automatiquement par CASCADE)
  DELETE FROM babies WHERE id = p_baby_id;
  
  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Accorder les permissions
GRANT EXECUTE ON FUNCTION create_baby_simple(uuid, text, text) TO anon;
GRANT EXECUTE ON FUNCTION create_baby_simple(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION create_log_simple(uuid, timestamptz, integer, text, boolean, boolean, text, integer, text) TO anon;
GRANT EXECUTE ON FUNCTION create_log_simple(uuid, timestamptz, integer, text, boolean, boolean, text, integer, text) TO authenticated;
GRANT EXECUTE ON FUNCTION update_baby_simple(uuid, text, date, decimal, text) TO anon;
GRANT EXECUTE ON FUNCTION update_baby_simple(uuid, text, date, decimal, text) TO authenticated;
GRANT EXECUTE ON FUNCTION update_log_simple(uuid, timestamptz, integer, text, boolean, boolean, text, integer, text) TO anon;
GRANT EXECUTE ON FUNCTION update_log_simple(uuid, timestamptz, integer, text, boolean, boolean, text, integer, text) TO authenticated;
GRANT EXECUTE ON FUNCTION delete_baby_simple(uuid, text) TO anon;
GRANT EXECUTE ON FUNCTION delete_baby_simple(uuid, text) TO authenticated;

-- Vérifier que les fonctions ont été créées
SELECT 
  routine_name, 
  routine_type,
  specific_name
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name LIKE '%simple%'
ORDER BY routine_name;
