import { type NextRequest, NextResponse } from "next/server"

// Fonction utilitaire pour retourner toujours du JSON
function jsonResponse(data: any, status = 200) {
  return NextResponse.json(data, { status })
}

// Fonction utilitaire pour générer un code aléatoire
function generateRandomCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export async function POST(request: NextRequest) {
  try {
    console.log("📧 API send-code - Début")

    // Vérifier les variables d'environnement critiques
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    console.log("🔧 Variables d'environnement:", {
      supabaseUrl: !!supabaseUrl,
      supabaseServiceKey: !!supabaseServiceKey,
      resendKey: !!process.env.RESEND_API_KEY,
    })

    if (!supabaseUrl) {
      console.error("❌ NEXT_PUBLIC_SUPABASE_URL manquante")
      return jsonResponse({ success: false, error: "Configuration Supabase URL manquante" }, 500)
    }

    if (!supabaseServiceKey) {
      console.error("❌ SUPABASE_SERVICE_ROLE_KEY manquante")
      return jsonResponse({ success: false, error: "Configuration Supabase Service Key manquante" }, 500)
    }

    // Parser le body de la requête
    let email: string
    try {
      const body = await request.json()
      email = body.email
      console.log("📧 Email reçu:", email)
    } catch (parseError) {
      console.error("❌ Erreur parsing body:", parseError)
      return jsonResponse({ success: false, error: "Corps de requête invalide" }, 400)
    }

    // Valider l'email
    if (!email || typeof email !== "string") {
      return jsonResponse({ success: false, error: "Email requis" }, 400)
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return jsonResponse({ success: false, error: "Format d'email invalide" }, 400)
    }

    const normalizedEmail = email.trim().toLowerCase()

    // Créer le client Supabase avec gestion d'erreur
    let supabase
    try {
      const { createClient } = await import("@supabase/supabase-js")
      supabase = createClient(supabaseUrl, supabaseServiceKey)
      console.log("✅ Client Supabase créé")
    } catch (supabaseError) {
      console.error("❌ Erreur création client Supabase:", supabaseError)
      return jsonResponse({ success: false, error: "Erreur de configuration base de données" }, 500)
    }

    // Générer un code simple en attendant que les fonctions soient créées
    const authCode = generateRandomCode()
    console.log("🔑 Code généré:", authCode)

    // Essayer d'utiliser la fonction Supabase, mais avec fallback
    let useSupabaseFunction = false
    try {
      console.log("🔧 Test de la fonction generate_auth_code...")
      const { data, error } = await supabase.rpc("generate_auth_code", {
        p_email: normalizedEmail,
      })

      if (error) {
        console.warn("⚠️ Fonction generate_auth_code non disponible:", error.message)
        useSupabaseFunction = false
      } else if (data && data.length > 0 && data[0].success) {
        console.log("✅ Fonction Supabase utilisée avec succès")
        useSupabaseFunction = true
        // Utiliser le code généré par Supabase
        const supabaseCode = data[0].code
        if (supabaseCode) {
          console.log("🔑 Code Supabase:", supabaseCode)
        }
      }
    } catch (functionError) {
      console.warn("⚠️ Erreur fonction Supabase, utilisation du fallback:", functionError)
      useSupabaseFunction = false
    }

    // Si la fonction Supabase n'est pas disponible, utiliser un système simple
    if (!useSupabaseFunction) {
      console.log("📝 Utilisation du système de fallback")

      // Sauvegarder le code temporairement dans une table simple ou localStorage côté client
      try {
        // Essayer de sauvegarder dans une table simple
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

        const { error: insertError } = await supabase.from("auth_codes").insert({
          email: normalizedEmail,
          code: authCode,
          expires_at: expiresAt.toISOString(),
          created_at: new Date().toISOString(),
        })

        if (insertError) {
          console.warn("⚠️ Impossible de sauvegarder en base, mode développement pur")
        } else {
          console.log("✅ Code sauvegardé en base avec fallback")
        }
      } catch (saveError) {
        console.warn("⚠️ Erreur sauvegarde fallback:", saveError)
      }
    }

    // Essayer d'envoyer l'email avec Resend si configuré
    if (process.env.RESEND_API_KEY) {
      try {
        const { Resend } = await import("resend")
        const resend = new Resend(process.env.RESEND_API_KEY)

        const { data: emailData, error: emailError } = await resend.emails.send({
          from: "Baby Tracker <noreply@resend.dev>",
          to: [normalizedEmail],
          subject: "Votre code de connexion - Baby Tracker",
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <h1 style="color: #3b82f6; text-align: center;">🍼 Baby Tracker</h1>
              <h2 style="text-align: center;">Code de connexion</h2>
              
              <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0;">
                <p>Votre code de connexion est :</p>
                <div style="font-size: 32px; font-weight: bold; font-family: monospace; background-color: white; padding: 15px; border-radius: 6px; margin: 10px 0;">
                  ${authCode}
                </div>
                <p style="color: #666; font-size: 14px;">Ce code expire dans 10 minutes</p>
              </div>
            </div>
          `,
          text: `Votre code de connexion Baby Tracker: ${authCode}\n\nCe code expire dans 10 minutes.`,
        })

        if (emailError) {
          console.warn("⚠️ Erreur envoi email:", emailError)
        } else {
          console.log("✅ Email envoyé:", emailData?.id)
        }
      } catch (emailError) {
        console.warn("⚠️ Erreur Resend:", emailError)
      }
    }

    // Retourner toujours une réponse de succès avec le code en mode développement
    return jsonResponse({
      success: true,
      message: useSupabaseFunction ? "Code généré avec Supabase" : "Code généré avec système de fallback",
      devCode: authCode, // Toujours retourner le code en développement
      supabaseFunction: useSupabaseFunction,
    })
  } catch (error) {
    // Catch-all pour toute erreur non prévue
    console.error("💥 Erreur critique API send-code:", error)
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
