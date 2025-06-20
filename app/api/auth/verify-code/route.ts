import { type NextRequest, NextResponse } from "next/server"
import { supabaseAdmin as supabase } from "@/lib/supabaseAdmin"

// Fonction utilitaire pour retourner toujours du JSON
function jsonResponse(data: any, status = 200) {
  return NextResponse.json(data, { status })
}

export async function POST(request: NextRequest) {
  try {
    console.log("🔍 API verify-code - Début")

    // Vérifier les variables Supabase
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error("❌ Variables Supabase manquantes")
      return jsonResponse({ success: false, error: "Configuration base de données manquante" }, 500)
    }

    // Parser le body de la requête
    let email: string, code: string
    try {
      const body = await request.json()
      email = body.email
      code = body.code
      console.log("🔍 Vérification pour:", email, "Code:", code)
    } catch (parseError) {
      console.error("❌ Erreur parsing body:", parseError)
      return jsonResponse({ success: false, error: "Corps de requête invalide" }, 400)
    }

    // Valider les paramètres
    if (!email || !code) {
      return jsonResponse({ success: false, error: "Email et code requis" }, 400)
    }

    const normalizedEmail = email.trim().toLowerCase()
    const normalizedCode = code.trim()

    if (normalizedCode.length !== 6 || !/^\d{6}$/.test(normalizedCode)) {
      return jsonResponse({ success: false, error: "Le code doit contenir 6 chiffres" }, 400)
    }

    // Créer le client Supabase
    try {
        //const { createClient } = await import("@supabase/supabase-js")
        //const supabase = createClient(supabaseUrl, supabaseServiceKey)

      console.log("✅ Client Supabase créé pour vérification")

      // Chercher le code dans la base de données (version simple)
      const { data: authCodes, error: selectError } = await supabase
        .from("auth_codes")
        .select("*")
        .eq("email", normalizedEmail)
        .eq("code", normalizedCode)
        .gt("expires_at", new Date().toISOString()) // Code non expiré
        .order("created_at", { ascending: false })
        .limit(1)

      if (selectError) {
        console.error("❌ Erreur recherche code:", selectError)
        return jsonResponse({ success: false, error: "Erreur lors de la vérification" }, 500)
      }

      if (!authCodes || authCodes.length === 0) {
        console.log("❌ Code invalide ou expiré")
        return jsonResponse({ success: false, error: "Code invalide ou expiré" }, 400)
      }

      const authCode = authCodes[0]
      console.log("✅ Code trouvé:", authCode.id)

      // Essayer de marquer le code comme utilisé (si la colonne existe)
      try {
        const { error: updateError } = await supabase
          .from("auth_codes")
          .update({ used_at: new Date().toISOString() })
          .eq("id", authCode.id)

        if (updateError) {
          console.warn("⚠️ Impossible de marquer le code comme utilisé (colonne used_at manquante?):", updateError)
          // Supprimer le code à la place
          const { error: deleteError } = await supabase.from("auth_codes").delete().eq("id", authCode.id)

          if (deleteError) {
            console.warn("⚠️ Impossible de supprimer le code:", deleteError)
          } else {
            console.log("✅ Code supprimé après utilisation")
          }
        } else {
          console.log("✅ Code marqué comme utilisé")
        }
      } catch (markError) {
        console.warn("⚠️ Erreur marquage code, suppression à la place:", markError)
        // Fallback: supprimer le code
        try {
          await supabase.from("auth_codes").delete().eq("id", authCode.id)
          console.log("✅ Code supprimé (fallback)")
        } catch (deleteError) {
          console.warn("⚠️ Impossible de supprimer le code:", deleteError)
        }
      }

      // Créer ou mettre à jour l'utilisateur dans la table users
      try {
        const { error: upsertError } = await supabase.from("users").upsert(
          {
            email: normalizedEmail,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          {
            onConflict: "email",
          },
        )

        if (upsertError) {
          console.warn("⚠️ Impossible de créer/mettre à jour l'utilisateur:", upsertError)
        } else {
          console.log("✅ Utilisateur créé/mis à jour")
        }
      } catch (userError) {
        console.warn("⚠️ Erreur gestion utilisateur:", userError)
      }

      // Nettoyer les anciens codes pour cet email (sauf celui qu'on vient d'utiliser)
      try {
        await supabase.from("auth_codes").delete().eq("email", normalizedEmail).neq("id", authCode.id)
        console.log("🧹 Anciens codes nettoyés")
      } catch (cleanupError) {
        console.warn("⚠️ Erreur nettoyage codes:", cleanupError)
      }

      return jsonResponse({
        success: true,
        message: "Code vérifié avec succès",
        user: { email: normalizedEmail },
      })
    } catch (supabaseError) {
      console.error("💥 Erreur Supabase:", supabaseError)
      return jsonResponse({ success: false, error: "Erreur de base de données" }, 500)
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
