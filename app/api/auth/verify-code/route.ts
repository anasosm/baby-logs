import { type NextRequest, NextResponse } from "next/server"

// Fonction utilitaire pour retourner toujours du JSON
function jsonResponse(data: any, status = 200) {
  return NextResponse.json(data, { status })
}

export async function POST(request: NextRequest) {
  try {
    console.log("🔍 API verify-code - Début")

    // Vérifier les variables d'environnement
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseServiceKey) {
      return jsonResponse({ success: false, error: "Configuration base de données manquante" }, 500)
    }

    // Parser le body
    let email: string, code: string
    try {
      const body = await request.json()
      email = body.email
      code = body.code
      console.log("🔍 Vérification pour:", email, "Code:", code)
    } catch (parseError) {
      return jsonResponse({ success: false, error: "Corps de requête invalide" }, 400)
    }

    if (!email || !code) {
      return jsonResponse({ success: false, error: "Email et code requis" }, 400)
    }

    const normalizedEmail = email.trim().toLowerCase()
    const normalizedCode = code.trim()

    // Créer le client Supabase
    let supabase
    try {
      const { createClient } = await import("@supabase/supabase-js")
      supabase = createClient(supabaseUrl, supabaseServiceKey)
    } catch (supabaseError) {
      return jsonResponse({ success: false, error: "Erreur de configuration base de données" }, 500)
    }

    // Essayer d'utiliser la fonction Supabase d'abord
    try {
      const { data, error } = await supabase.rpc("verify_auth_code", {
        p_email: normalizedEmail,
        p_code: normalizedCode,
      })

      if (!error && data && data.length > 0) {
        const result = data[0]
        if (result.success) {
          console.log("✅ Vérification réussie avec fonction Supabase")
          return jsonResponse({ success: true, message: "Code vérifié avec succès" })
        } else {
          return jsonResponse({ success: false, error: result.message || "Code invalide" }, 400)
        }
      }
    } catch (functionError) {
      console.warn("⚠️ Fonction verify_auth_code non disponible, utilisation du fallback")
    }

    // Fallback : vérifier dans la table auth_codes directement
    try {
      const { data: authCodes, error: selectError } = await supabase
        .from("auth_codes")
        .select("*")
        .eq("email", normalizedEmail)
        .eq("code", normalizedCode)
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false })
        .limit(1)

      if (selectError) {
        console.error("❌ Erreur requête auth_codes:", selectError)
        return jsonResponse({ success: false, error: "Erreur de vérification" }, 500)
      }

      if (!authCodes || authCodes.length === 0) {
        return jsonResponse({ success: false, error: "Code invalide ou expiré" }, 400)
      }

      // Code valide, le supprimer
      const { error: deleteError } = await supabase
        .from("auth_codes")
        .delete()
        .eq("email", normalizedEmail)
        .eq("code", normalizedCode)

      if (deleteError) {
        console.warn("⚠️ Erreur suppression code:", deleteError)
      }

      console.log("✅ Vérification réussie avec fallback")
      return jsonResponse({ success: true, message: "Code vérifié avec succès (fallback)" })
    } catch (fallbackError) {
      console.error("❌ Erreur fallback:", fallbackError)
      return jsonResponse({ success: false, error: "Erreur de vérification" }, 500)
    }
  } catch (error) {
    console.error("💥 Erreur critique API verify-code:", error)
    return jsonResponse(
      {
        success: false,
        error: "Erreur serveur critique",
        details: error instanceof Error ? error.message : "Erreur inconnue",
      },
      500,
    )
  }
}
