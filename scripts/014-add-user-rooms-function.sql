-- Fonction pour récupérer les rooms d'un utilisateur spécifique
CREATE OR REPLACE FUNCTION get_user_rooms(user_email text)
RETURNS TABLE(
    id uuid,
    code text,
    owner_email text,
    created_at timestamptz
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Définir le contexte utilisateur
    PERFORM set_config('app.current_user_email', user_email, true);
    
    -- Retourner les rooms de l'utilisateur
    RETURN QUERY
    SELECT r.id, r.code, r.owner_email, r.created_at
    FROM rooms r
    WHERE r.owner_email = user_email
    ORDER BY r.created_at DESC;
END;
$$;
