-- Corriger la fonction get_accessible_rooms pour résoudre l'ambiguïté de colonne

-- Supprimer la fonction existante
DROP FUNCTION IF EXISTS get_accessible_rooms(text);

-- Recréer la fonction avec des références de colonnes qualifiées
CREATE OR REPLACE FUNCTION get_accessible_rooms(p_user_email text)
RETURNS TABLE(
    id uuid,
    code text,
    owner_email text,
    created_at timestamptz,
    access_type text,
    is_owner boolean
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Définir le contexte utilisateur
    PERFORM set_config('app.current_user_email', p_user_email, true);
    
    -- Retourner toutes les rooms accessibles
    RETURN QUERY
    -- Rooms dont l'utilisateur est propriétaire
    SELECT 
        r.id, 
        r.code, 
        r.owner_email, 
        r.created_at, 
        'owner'::text as access_type, 
        true as is_owner
    FROM rooms r
    WHERE r.owner_email = p_user_email
    
    UNION
    
    -- Rooms partagées avec l'utilisateur
    SELECT 
        r.id, 
        r.code, 
        r.owner_email, 
        r.created_at, 
        ra.access_type, 
        false as is_owner
    FROM rooms r
    JOIN room_access ra ON r.id = ra.room_id
    WHERE ra.user_email = p_user_email
    
    ORDER BY created_at DESC;
END;
$$;

-- Accorder les permissions
GRANT EXECUTE ON FUNCTION get_accessible_rooms(text) TO anon;
GRANT EXECUTE ON FUNCTION get_accessible_rooms(text) TO authenticated;

-- Vérifier que la fonction existe
SELECT 
  routine_name, 
  routine_type,
  specific_name
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name = 'get_accessible_rooms';
