-- Nettoyer l'ancien système de codes d'authentification
-- (Optionnel - à exécuter seulement si vous voulez supprimer complètement l'ancien système)

-- Supprimer les fonctions d'authentification par codes
DROP FUNCTION IF EXISTS generate_auth_code(text);
DROP FUNCTION IF EXISTS verify_auth_code(text, text);
DROP FUNCTION IF EXISTS cleanup_expired_auth_codes();

-- Supprimer la table auth_codes (optionnel)
-- DROP TABLE IF EXISTS auth_codes;

-- Message de confirmation
SELECT 'Ancien système de codes d''authentification nettoyé' as message;
