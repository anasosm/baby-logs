import { type NextRequest, NextResponse } from "next/server"
import { Resend } from "resend"
import { createClient } from "@supabase/supabase-js"

// Créer le client Supabase côté serveur
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("❌ Variables Supabase manquantes:", {
    supabaseUrl: !!supabaseUrl,
    supabaseServiceKey: !!supabaseServiceKey,
  })
}

const supabase = createClient(supabaseUrl!, supabaseServiceKey!)

// Initialiser Resend seulement si la clé API est présente
let resend: Resend | null = null
if (process.env.RESEND_API_KEY) {
  resend = new Resend(process.env.RESEND_API_KEY)
  console.log("✅ Resend configuré")
} else {
  console.warn("⚠️ RESEND_API_KEY non définie - mode développement")
}

export async function POST(request: NextRequest) {
  try {
    console.log("📧 API send-code appelée")

    // Vérifier les variables d'environnement
    if (!supabaseUrl || !supabaseServiceKey) {
      console.error("❌ Variables Supabase manquantes")
      return NextResponse.json({ success: false, error: "Configuration serveur incomplète" }, { status: 500 })
    }

    const { email } = await request.json()

    // Valider l'email
    if (!email || typeof email !== "string") {
      return NextResponse.json({ success: false, error: "Email requis" }, { status: 400 })
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json({ success: false, error: "Format d'email invalide" }, { status: 400 })
    }

    const normalizedEmail = email.trim().toLowerCase()
    console.log("📧 Génération du code pour:", normalizedEmail)

    // Tester la connexion Supabase d'abord
    try {
      const { data: testData, error: testError } = await supabase.from("users").select("count").limit(1).single()

      console.log("🔗 Test connexion Supabase:", testError ? "❌ Erreur" : "✅ OK")
    } catch (testError) {
      console.log("🔗 Test connexion Supabase: ⚠️ Table users peut ne pas exister")
    }

    // Générer le code via Supabase
    try {
      console.log("🔧 Appel de generate_auth_code avec:", { p_email: normalizedEmail })

      const { data, error } = await supabase.rpc("generate_auth_code", {
        p_email: normalizedEmail,
      })

      console.log("📊 Réponse generate_auth_code:", { data, error })

      if (error) {
        console.error("❌ Erreur génération code:", error)

        // Vérifier si c'est une erreur de fonction manquante
        if (error.message?.includes("Could not find the function")) {
          return NextResponse.json(
            {
              success: false,
              error:
                "Fonction d'authentification non trouvée. Veuillez exécuter le script 029-recreate-auth-codes-system.sql",
            },
            { status: 500 },
          )
        }

        return NextResponse.json(
          { success: false, error: "Erreur lors de la génération du code: " + error.message },
          { status: 500 },
        )
      }

      if (!data || data.length === 0) {
        console.error("❌ Aucune donnée retournée par generate_auth_code")
        return NextResponse.json({ success: false, error: "Aucune réponse du serveur" }, { status: 500 })
      }

      const result = data[0]
      console.log("📋 Résultat generate_auth_code:", result)

      if (!result.success) {
        console.error("❌ Échec génération code:", result.message)
        return NextResponse.json({ success: false, error: result.message }, { status: 400 })
      }

      const authCode = result.code
      console.log("🔑 Code généré:", authCode)

      // Si Resend n'est pas configuré, retourner le code pour le développement
      if (!resend) {
        console.warn("⚠️ Resend non configuré - retour du code pour développement")
        return NextResponse.json({
          success: true,
          message: "Code généré (mode développement)",
          devCode: authCode, // Pour le développement uniquement
        })
      }

      // Envoyer l'email avec Resend
      try {
        const { data: emailData, error: emailError } = await resend.emails.send({
          from: "Baby Tracker <noreply@an45.co>", // Domaine par défaut de Resend
          to: [normalizedEmail],
          subject: "Votre code de connexion - Baby Tracker",
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #3b82f6; margin-bottom: 10px;">🍼 Baby Tracker</h1>
                <h2 style="color: #374151; margin-top: 0;">Code de connexion</h2>
              </div>
              
              <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; text-align: center; margin-bottom: 20px;">
                <p style="color: #374151; margin-bottom: 15px;">Votre code de connexion est :</p>
                <div style="font-size: 32px; font-weight: bold; color: #1f2937; letter-spacing: 8px; font-family: monospace; background-color: white; padding: 15px; border-radius: 6px; border: 2px solid #e5e7eb;">
                  ${authCode}
                </div>
              </div>
              
              <div style="color: #6b7280; font-size: 14px; line-height: 1.5;">
                <p><strong>Instructions :</strong></p>
                <ul style="margin: 10px 0; padding-left: 20px;">
                  <li>Entrez ce code dans l'application Baby Tracker</li>
                  <li>Ce code expire dans <strong>10 minutes</strong></li>
                  <li>Ne partagez pas ce code avec d'autres personnes</li>
                </ul>
                
                <p style="margin-top: 20px;">
                  Si vous n'avez pas demandé ce code, vous pouvez ignorer cet email.
                </p>
              </div>
              
              <div style="border-top: 1px solid #e5e7eb; margin-top: 30px; padding-top: 20px; text-align: center; color: #9ca3af; font-size: 12px;">
                <p>Baby Tracker - Suivi d'activités pour bébé</p>
              </div>
            </div>
          `,
          text: `
Votre code de connexion Baby Tracker

Code: ${authCode}

Ce code expire dans 10 minutes.
Entrez-le dans l'application pour vous connecter.

Si vous n'avez pas demandé ce code, ignorez cet email.

Baby Tracker - Suivi d'activités pour bébé
          `,
        })

        if (emailError) {
          console.error("❌ Erreur envoi email:", emailError)
          // En cas d'erreur email, retourner quand même le code en mode dev
          return NextResponse.json({
            success: true,
            message: "Code généré mais erreur envoi email",
            devCode: authCode,
            emailError: emailError.message,
          })
        }

        console.log("✅ Email envoyé avec succès:", emailData?.id)

        return NextResponse.json({
          success: true,
          message: "Code envoyé par email",
          devCode: authCode, // Garder en mode dev pour les tests
        })
      } catch (emailError) {
        console.error("💥 Erreur Resend:", emailError)
        // En cas d'erreur email, retourner quand même le code en mode dev
        return NextResponse.json({
          success: true,
          message: "Code généré mais erreur envoi email",
          devCode: authCode,
        })
      }
    } catch (supabaseError) {
      console.error("💥 Erreur Supabase:", supabaseError)
      return NextResponse.json(
        { success: false, error: "Erreur de base de données: " + (supabaseError as Error).message },
        { status: 500 },
      )
    }
  } catch (error) {
    console.error("💥 Erreur API send-code:", error)
    return NextResponse.json(
      { success: false, error: "Erreur serveur interne: " + (error as Error).message },
      { status: 500 },
    )
  }
}
