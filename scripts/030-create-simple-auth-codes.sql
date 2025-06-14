-- Créer une table simple pour les codes d'authentification
CREATE TABLE IF NOT EXISTS auth_codes (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    code VARCHAR(6) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    used_at TIMESTAMP WITH TIME ZONE NULL
);

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_auth_codes_email ON auth_codes(email);
CREATE INDEX IF NOT EXISTS idx_auth_codes_expires_at ON auth_codes(expires_at);

-- Activer RLS
ALTER TABLE auth_codes ENABLE ROW LEVEL SECURITY;

-- Politique pour permettre l'insertion et la lecture
CREATE POLICY IF NOT EXISTS "Allow insert auth codes" ON auth_codes
    FOR INSERT WITH CHECK (true);

CREATE POLICY IF NOT EXISTS "Allow select auth codes" ON auth_codes
    FOR SELECT USING (true);

CREATE POLICY IF NOT EXISTS "Allow update auth codes" ON auth_codes
    FOR UPDATE USING (true);

CREATE POLICY IF NOT EXISTS "Allow delete auth codes" ON auth_codes
    FOR DELETE USING (true);

-- Fonction pour nettoyer les codes expirés
CREATE OR REPLACE FUNCTION cleanup_expired_auth_codes()
RETURNS void AS $$
BEGIN
    DELETE FROM auth_codes 
    WHERE expires_at < NOW() - INTERVAL '1 hour';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Donner les permissions nécessaires
GRANT ALL ON auth_codes TO anon;
GRANT ALL ON auth_codes TO authenticated;
GRANT USAGE ON SEQUENCE auth_codes_id_seq TO anon;
GRANT USAGE ON SEQUENCE auth_codes_id_seq TO authenticated;

-- Log de confirmation
DO $$
BEGIN
    RAISE NOTICE 'Table auth_codes créée avec succès';
END $$;
