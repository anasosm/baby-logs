-- Créer une table pour stocker les codes d'authentification
CREATE TABLE IF NOT EXISTS auth_codes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL,
  code TEXT NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  used BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Créer des index pour les performances
CREATE INDEX IF NOT EXISTS idx_auth_codes_email ON auth_codes(email);
CREATE INDEX IF NOT EXISTS idx_auth_codes_code ON auth_codes(code);
CREATE INDEX IF NOT EXISTS idx_auth_codes_expires_at ON auth_codes(expires_at);

-- Activer RLS sur la table auth_codes
ALTER TABLE auth_codes ENABLE ROW LEVEL SECURITY;

-- Créer des politiques RLS pour auth_codes (très permissives pour les fonctions système)
CREATE POLICY "Allow auth code operations" ON auth_codes
    FOR ALL 
    USING (true)
    WITH CHECK (true);

-- Fonction pour générer un code d'authentification
CREATE OR REPLACE FUNCTION generate_auth_code(p_email text)
RETURNS TABLE(
    success boolean,
    code text,
    message text
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_code text;
    v_expires_at timestamptz;
BEGIN
    -- Valider l'email
    IF p_email IS NULL OR p_email = '' OR p_email !~ '^[^@]+@[^@]+\.[^@]+$' THEN
        RETURN QUERY SELECT false, ''::text, 'Email invalide'::text;
        RETURN;
    END IF;
    
    -- Normaliser l'email
    p_email := lower(trim(p_email));
    
    -- Générer un code à 6 chiffres
    v_code := LPAD(FLOOR(RANDOM() * 1000000)::text, 6, '0');
    
    -- Définir l'expiration (10 minutes)
    v_expires_at := NOW() + INTERVAL '10 minutes';
    
    -- Invalider les anciens codes pour cet email
    UPDATE auth_codes 
    SET used = true 
    WHERE email = p_email AND used = false AND expires_at > NOW();
    
    -- Insérer le nouveau code
    INSERT INTO auth_codes (email, code, expires_at)
    VALUES (p_email, v_code, v_expires_at);
    
    -- Retourner le code (en production, ceci serait envoyé par email)
    RETURN QUERY SELECT true, v_code, 'Code généré avec succès'::text;
END;
$$;

-- Fonction pour vérifier un code d'authentification
CREATE OR REPLACE FUNCTION verify_auth_code(p_email text, p_code text)
RETURNS TABLE(
    success boolean,
    message text,
    user_email text
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_code_record auth_codes%ROWTYPE;
    v_user_exists boolean;
BEGIN
    -- Valider les paramètres
    IF p_email IS NULL OR p_email = '' OR p_code IS NULL OR p_code = '' THEN
        RETURN QUERY SELECT false, 'Email et code requis'::text, ''::text;
        RETURN;
    END IF;
    
    -- Normaliser l'email
    p_email := lower(trim(p_email));
    
    -- Chercher le code valide
    SELECT * INTO v_code_record
    FROM auth_codes 
    WHERE email = p_email 
    AND code = p_code 
    AND used = false 
    AND expires_at > NOW()
    ORDER BY created_at DESC
    LIMIT 1;
    
    -- Vérifier si le code existe et est valide
    IF v_code_record.id IS NULL THEN
        RETURN QUERY SELECT false, 'Code invalide ou expiré'::text, ''::text;
        RETURN;
    END IF;
    
    -- Marquer le code comme utilisé
    UPDATE auth_codes 
    SET used = true 
    WHERE id = v_code_record.id;
    
    -- Vérifier si l'utilisateur existe
    SELECT EXISTS(SELECT 1 FROM users WHERE email = p_email) INTO v_user_exists;
    
    -- Créer l'utilisateur s'il n'existe pas
    IF NOT v_user_exists THEN
        INSERT INTO users (email) VALUES (p_email)
        ON CONFLICT (email) DO NOTHING;
    END IF;
    
    -- Définir le contexte utilisateur
    PERFORM set_config('app.current_user_email', p_email, true);
    
    -- Retourner le succès
    RETURN QUERY SELECT true, 'Authentification réussie'::text, p_email;
END;
$$;

-- Fonction pour nettoyer les codes expirés (à exécuter périodiquement)
CREATE OR REPLACE FUNCTION cleanup_expired_auth_codes()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    deleted_count integer;
BEGIN
    -- Supprimer les codes expirés ou utilisés de plus de 24h
    DELETE FROM auth_codes 
    WHERE expires_at < NOW() - INTERVAL '24 hours'
    OR (used = true AND created_at < NOW() - INTERVAL '24 hours');
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    
    RETURN deleted_count;
END;
$$;

-- Accorder les permissions
GRANT EXECUTE ON FUNCTION generate_auth_code(text) TO anon;
GRANT EXECUTE ON FUNCTION generate_auth_code(text) TO authenticated;
GRANT EXECUTE ON FUNCTION verify_auth_code(text, text) TO anon;
GRANT EXECUTE ON FUNCTION verify_auth_code(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION cleanup_expired_auth_codes() TO anon;
GRANT EXECUTE ON FUNCTION cleanup_expired_auth_codes() TO authenticated;

-- Vérifier que les fonctions ont été créées
SELECT 'Fonctions d''authentification créées:' as info;
SELECT 
  routine_name, 
  routine_type,
  specific_name
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name LIKE '%auth%'
ORDER BY routine_name;
