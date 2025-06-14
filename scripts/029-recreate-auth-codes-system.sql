-- Recréer le système d'authentification par codes
-- Supprimer les anciennes fonctions si elles existent
DROP FUNCTION IF EXISTS generate_auth_code(text);
DROP FUNCTION IF EXISTS verify_auth_code(text, text);
DROP FUNCTION IF EXISTS cleanup_expired_auth_codes();

-- Créer la table auth_codes si elle n'existe pas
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

-- Supprimer les anciennes politiques
DROP POLICY IF EXISTS "Allow auth code operations" ON auth_codes;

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
    
    -- Retourner le code
    RETURN QUERY SELECT true, v_code, 'Code généré avec succès'::text;
    
EXCEPTION
    WHEN OTHERS THEN
        -- En cas d'erreur, retourner un message d'erreur
        RETURN QUERY SELECT false, ''::text, ('Erreur: ' || SQLERRM)::text;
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
    
    -- Retourner le succès
    RETURN QUERY SELECT true, 'Authentification réussie'::text, p_email;
    
EXCEPTION
    WHEN OTHERS THEN
        -- En cas d'erreur, retourner un message d'erreur
        RETURN QUERY SELECT false, ('Erreur: ' || SQLERRM)::text, ''::text;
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
    
EXCEPTION
    WHEN OTHERS THEN
        -- En cas d'erreur, retourner 0
        RETURN 0;
END;
$$;

-- Accorder les permissions nécessaires
GRANT USAGE ON SCHEMA public TO anon;
GRANT USAGE ON SCHEMA public TO authenticated;

-- Permissions sur la table auth_codes
GRANT SELECT, INSERT, UPDATE, DELETE ON auth_codes TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON auth_codes TO authenticated;

-- Permissions sur les fonctions
GRANT EXECUTE ON FUNCTION generate_auth_code(text) TO anon;
GRANT EXECUTE ON FUNCTION generate_auth_code(text) TO authenticated;
GRANT EXECUTE ON FUNCTION verify_auth_code(text, text) TO anon;
GRANT EXECUTE ON FUNCTION verify_auth_code(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION cleanup_expired_auth_codes() TO anon;
GRANT EXECUTE ON FUNCTION cleanup_expired_auth_codes() TO authenticated;

-- Vérifier que les fonctions ont été créées
SELECT 'Système d''authentification par codes recréé avec succès!' as message;

-- Lister les fonctions créées
SELECT 
  routine_name as "Fonction", 
  routine_type as "Type",
  specific_name as "Nom spécifique"
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name IN ('generate_auth_code', 'verify_auth_code', 'cleanup_expired_auth_codes')
ORDER BY routine_name;

-- Vérifier la table
SELECT 'Table auth_codes:' as info;
SELECT 
  column_name as "Colonne",
  data_type as "Type",
  is_nullable as "Nullable"
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'auth_codes'
ORDER BY ordinal_position;
