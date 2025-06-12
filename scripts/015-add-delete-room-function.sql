-- Fonction pour supprimer une room par son propriétaire
CREATE OR REPLACE FUNCTION delete_room(p_room_id uuid, p_user_email text)
RETURNS TABLE(
    success boolean,
    message text
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_owner_email text;
    v_room_code text;
BEGIN
    -- Vérifier si la room existe et récupérer son propriétaire
    SELECT owner_email, code INTO v_owner_email, v_room_code FROM rooms WHERE id = p_room_id;
    
    -- Vérifier si l'utilisateur est le propriétaire
    IF v_owner_email IS NULL THEN
        RETURN QUERY SELECT false, 'Room non trouvée';
        RETURN;
    END IF;
    
    IF v_owner_email <> p_user_email THEN
        RETURN QUERY SELECT false, 'Vous n''êtes pas autorisé à supprimer cette room';
        RETURN;
    END IF;
    
    -- Définir le contexte utilisateur
    PERFORM set_config('app.current_user_email', p_user_email, true);
    
    -- Supprimer d'abord les logs associés aux bébés de cette room
    DELETE FROM logs
    WHERE baby_id IN (SELECT id FROM babies WHERE room_id = p_room_id);
    
    -- Supprimer les bébés associés à cette room
    DELETE FROM babies WHERE room_id = p_room_id;
    
    -- Supprimer la room
    DELETE FROM rooms WHERE id = p_room_id;
    
    -- Retourner le succès
    RETURN QUERY SELECT true, 'Room ' || v_room_code || ' supprimée avec succès';
END;
$$;
