-- Fonction pour supprimer un log
CREATE OR REPLACE FUNCTION delete_log_simple(
  p_log_id UUID,
  p_user_email TEXT
)
RETURNS TABLE(
  success BOOLEAN,
  message TEXT
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_baby_id UUID;
  v_room_id UUID;
  v_user_id UUID;
  v_access_type TEXT;
BEGIN
  -- Vérifier que l'utilisateur existe
  SELECT id INTO v_user_id FROM users WHERE email = p_user_email;
  IF v_user_id IS NULL THEN
    RETURN QUERY SELECT FALSE, 'Utilisateur non trouvé';
    RETURN;
  END IF;

  -- Récupérer l'ID du bébé et de la room depuis le log
  SELECT baby_id INTO v_baby_id FROM logs WHERE id = p_log_id;
  IF v_baby_id IS NULL THEN
    RETURN QUERY SELECT FALSE, 'Log non trouvé';
    RETURN;
  END IF;

  SELECT room_id INTO v_room_id FROM babies WHERE id = v_baby_id;
  IF v_room_id IS NULL THEN
    RETURN QUERY SELECT FALSE, 'Bébé non trouvé';
    RETURN;
  END IF;

  -- Vérifier les permissions
  SELECT 
    CASE 
      WHEN r.owner_email = p_user_email THEN 'owner'
      WHEN ra.access_type IS NOT NULL THEN ra.access_type
      ELSE 'none'
    END INTO v_access_type
  FROM rooms r
  LEFT JOIN room_access ra ON ra.room_id = r.id AND ra.user_email = p_user_email
  WHERE r.id = v_room_id;

  IF v_access_type NOT IN ('owner', 'editor') THEN
    RETURN QUERY SELECT FALSE, 'Permissions insuffisantes pour supprimer un log';
    RETURN;
  END IF;

  -- Supprimer le log
  DELETE FROM logs WHERE id = p_log_id;

  IF NOT FOUND THEN
    RETURN QUERY SELECT FALSE, 'Échec de la suppression du log';
    RETURN;
  END IF;

  RETURN QUERY SELECT TRUE, 'Log supprimé avec succès';
END;
$$;

-- Accorder les permissions
GRANT EXECUTE ON FUNCTION delete_log_simple(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION delete_log_simple(UUID, TEXT) TO anon;
