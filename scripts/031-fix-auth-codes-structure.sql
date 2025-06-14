-- Ajouter la colonne used_at si elle n'existe pas
DO $$
BEGIN
    -- Vérifier si la colonne used_at existe
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'auth_codes' 
        AND column_name = 'used_at'
    ) THEN
        ALTER TABLE auth_codes ADD COLUMN used_at TIMESTAMP WITH TIME ZONE NULL;
        RAISE NOTICE 'Colonne used_at ajoutée à auth_codes';
    ELSE
        RAISE NOTICE 'Colonne used_at existe déjà dans auth_codes';
    END IF;
END $$;

-- S'assurer que la table a la bonne structure
CREATE TABLE IF NOT EXISTS auth_codes (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    code VARCHAR(6) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    used_at TIMESTAMP WITH TIME ZONE NULL
);

-- Recréer les index si nécessaire
DROP INDEX IF EXISTS idx_auth_codes_email;
DROP INDEX IF EXISTS idx_auth_codes_expires_at;
DROP INDEX IF EXISTS idx_auth_codes_code;

CREATE INDEX idx_auth_codes_email ON auth_codes(email);
CREATE INDEX idx_auth_codes_expires_at ON auth_codes(expires_at);
CREATE INDEX idx_auth_codes_code ON auth_codes(code);
CREATE INDEX idx_auth_codes_used_at ON auth_codes(used_at);

-- S'assurer que RLS est activé
ALTER TABLE auth_codes ENABLE ROW LEVEL SECURITY;

-- Supprimer les anciennes politiques
DROP POLICY IF EXISTS "Allow insert auth codes" ON auth_codes;
DROP POLICY IF EXISTS "Allow select auth codes" ON auth_codes;
DROP POLICY IF EXISTS "Allow update auth codes" ON auth_codes;
DROP POLICY IF EXISTS "Allow delete auth codes" ON auth_codes;

-- Recréer les politiques
CREATE POLICY "Allow insert auth codes" ON auth_codes
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow select auth codes" ON auth_codes
    FOR SELECT USING (true);

CREATE POLICY "Allow update auth codes" ON auth_codes
    FOR UPDATE USING (true);

CREATE POLICY "Allow delete auth codes" ON auth_codes
    FOR DELETE USING (true);

-- Donner les permissions
GRANT ALL ON auth_codes TO anon;
GRANT ALL ON auth_codes TO authenticated;
GRANT USAGE ON SEQUENCE auth_codes_id_seq TO anon;
GRANT USAGE ON SEQUENCE auth_codes_id_seq TO authenticated;

-- Fonction pour nettoyer les codes expirés
CREATE OR REPLACE FUNCTION cleanup_expired_auth_codes()
RETURNS void AS $$
BEGIN
    DELETE FROM auth_codes 
    WHERE expires_at < NOW() - INTERVAL '1 hour';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Vérifier la structure finale
DO $$
DECLARE
    col_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO col_count
    FROM information_schema.columns 
    WHERE table_name = 'auth_codes';
    
    RAISE NOTICE 'Table auth_codes a % colonnes', col_count;
    
    -- Lister les colonnes
    FOR col_count IN 
        SELECT column_name FROM information_schema.columns 
        WHERE table_name = 'auth_codes' 
        ORDER BY ordinal_position
    LOOP
        RAISE NOTICE 'Colonne: %', col_count;
    END LOOP;
END $$;
