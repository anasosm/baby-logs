import { type NextRequest, NextResponse } from "next/server"
import { Resend } from "resend"
import { supabaseAdmin as supabase } from "@/lib/supabaseAdmin"

// Fonction utilitaire pour retourner toujours du JSON
function jsonResponse(data: any, status = 200) {
  return NextResponse.json(data, { status })
}

// Fonction utilitaire pour générer un code aléatoire
function generateRandomCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

// Template d'email HTML
function getEmailTemplate(code: string, email: string) {
  return `
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Code de connexion - Baby Tracker</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f8fafc;">
    <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff;">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 20px; text-align: center;">
            <div style="font-size: 48px; margin-bottom: 10px;">🍼</div>
            <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 600;">Baby Tracker</h1>
            <p style="color: #e2e8f0; margin: 10px 0 0 0; font-size: 16px;">Suivi d'activités pour bébé</p>
        </div>
        
        <!-- Content -->
        <div style="padding: 40px 20px;">
            <h2 style="color: #1a202c; margin: 0 0 20px 0; font-size: 24px; font-weight: 600; text-align: center;">
                Votre code de connexion
            </h2>
            
            <p style="color: #4a5568; font-size: 16px; line-height: 1.6; margin: 0 0 30px 0; text-align: center;">
                Bonjour ! Voici votre code de connexion pour accéder à Baby Tracker :
            </p>
            
            <!-- Code Box -->
            <div style="background-color: #f7fafc; border: 2px solid #e2e8f0; border-radius: 12px; padding: 30px; text-align: center; margin: 30px 0;">
                <div style="font-size: 36px; font-weight: bold; color: #2d3748; letter-spacing: 8px; font-family: 'Courier New', monospace; margin-bottom: 15px;">
                    ${code}
                </div>
                <p style="color: #718096; font-size: 14px; margin: 0;">
                    ⏰ Ce code expire dans <strong>10 minutes</strong>
                </p>
            </div>
            
            <!-- Instructions -->
            <div style="background-color: #edf2f7; border-radius: 8px; padding: 20px; margin: 30px 0;">
                <h3 style="color: #2d3748; margin: 0 0 15px 0; font-size: 18px; font-weight: 600;">
                    📋 Instructions
                </h3>
                <ul style="color: #4a5568; margin: 0; padding-left: 20px; line-height: 1.6;">
                    <li>Copiez ce code à 6 chiffres</li>
                    <li>Collez-le dans l'application Baby Tracker</li>
                    <li>Cliquez sur "Vérifier le code"</li>
                </ul>
            </div>
            
            <!-- Security Notice -->
            <div style="border-left: 4px solid #f6ad55; background-color: #fffaf0; padding: 15px 20px; margin: 30px 0;">
                <p style="color: #c05621; margin: 0; font-size: 14px;">
                    🔒 <strong>Sécurité :</strong> Ne partagez jamais ce code avec d'autres personnes. 
                    Si vous n'avez pas demandé ce code, vous pouvez ignorer cet email.
                </p>
            </div>
        </div>
        
        <!-- Footer -->
        <div style="background-color: #f7fafc; padding: 30px 20px; text-align: center; border-top: 1px solid #e2e8f0;">
            <p style="color: #718096; font-size: 14px; margin: 0 0 10px 0;">
                Cet email a été envoyé à <strong>${email}</strong>
            </p>
            <p style="color: #a0aec0; font-size: 12px; margin: 0;">
                Baby Tracker © ${new Date().getFullYear()} - Application de suivi d'activités pour bébé
            </p>
        </div>
    </div>
</body>
</html>
  `
}

// Template d'email texte
function getTextTemplate(code: string, email: string) {
  return `
🍼 BABY TRACKER - Code de connexion

Bonjour !

Votre code de connexion est : ${code}

⏰ Ce code expire dans 10 minutes.

INSTRUCTIONS :
1. Copiez ce code à 6 chiffres
2. Collez-le dans l'application Baby Tracker  
3. Cliquez sur "Vérifier le code"

🔒 SÉCURITÉ :
Ne partagez jamais ce code avec d'autres personnes.
Si vous n'avez pas demandé ce code, ignorez cet email.

---
Cet email a été envoyé à ${email}
Baby Tracker © ${new Date().getFullYear()}
  `
}

export async function POST(request: NextRequest) {
  try {
    console.log("📧 API send-code - Début")

    // Vérifier la configuration Resend en premier
    const resendApiKey = process.env.RESEND_API_KEY
    if (!resendApiKey) {
      console.error("❌ RESEND_API_KEY manquante")
      return jsonResponse({ success: false, error: "Service d'email non configuré" }, 500)
    }

    console.log("✅ Resend API Key configurée")

    // Vérifier les variables Supabase
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    console.log("🔧 Variables d'environnement:", {
      supabaseUrl: !!supabaseUrl,
      supabaseServiceKey: !!supabaseServiceKey,
      resendKey: !!resendApiKey,
    })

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

    // Générer le code
    const authCode = generateRandomCode()
    console.log("🔑 Code généré:", authCode)

    // Sauvegarder le code en base de données si possible
    if (supabaseUrl && supabaseServiceKey) {
      try {

        //const { createClient } = await import("@supabase/supabase-js")
        //const supabase = createClient(supabaseUrl, supabaseServiceKey)
        
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

        // Supprimer les anciens codes pour cet email
        await supabaseAdmin.from("auth_codes").delete().eq("email", normalizedEmail)

        // Insérer le nouveau code
        const { error: insertError } = await supabaseAdmin.from("auth_codes").insert({
          email: normalizedEmail,
          code: authCode,
          expires_at: expiresAt.toISOString(),
          created_at: new Date().toISOString(),
        })

        if (insertError) {
          console.warn("⚠️ Impossible de sauvegarder en base:", insertError.message)
        } else {
          console.log("✅ Code sauvegardé en base de données")
        }
      } catch (supabaseError) {
        console.warn("⚠️ Erreur Supabase:", supabaseError)
      }
    }

    // Envoyer l'email avec Resend
    try {
      console.log("📤 Envoi de l'email via Resend...")

      const resend = new Resend(resendApiKey)

      const { data: emailData, error: emailError } = await resend.emails.send({
        from: "Baby Activity lite <noreply@an45.co>", // Utiliser le domaine par défaut de Resend
        to: [normalizedEmail],
        subject: "🍼 Votre code de connexion - Baby Tracker",
        html: getEmailTemplate(authCode, normalizedEmail),
        text: getTextTemplate(authCode, normalizedEmail),
        headers: {
          "X-Entity-Ref-ID": `baby-tracker-auth-${Date.now()}`,
        },
      })

      if (emailError) {
        console.error("❌ Erreur envoi email Resend:", emailError)
        return jsonResponse(
          {
            success: false,
            error: "Erreur lors de l'envoi de l'email",
            details: emailError.message,
          },
          500,
        )
      }

      console.log("✅ Email envoyé avec succès!")
      console.log("📧 ID Email:", emailData?.id)

      return jsonResponse({
        success: true,
        message: "Code envoyé par email avec succès",
        emailId: emailData?.id,
        // En développement, on peut retourner le code pour les tests
        ...(process.env.NODE_ENV === "development" && { devCode: authCode }),
      })
    } catch (emailError) {
      console.error("💥 Erreur critique Resend:", emailError)
      return jsonResponse(
        {
          success: false,
          error: "Erreur critique lors de l'envoi de l'email",
          details: emailError instanceof Error ? emailError.message : "Erreur inconnue",
        },
        500,
      )
    }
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
