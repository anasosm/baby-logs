"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { setCurrentUser, setUserContext } from "@/lib/auth-magic-link"
import { Baby } from "lucide-react"

export default function AuthCallbackPage() {
  const router = useRouter()
  const [status, setStatus] = useState("Connexion en cours...")

  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        setStatus("Traitement de l'authentification...")

        // Supabase gère automatiquement les tokens dans l'URL
        // On n'a qu'à récupérer la session
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession()

        console.log("🔍 Session récupérée:", session?.user?.email)

        if (error) {
          console.error("❌ Erreur session:", error)
          setStatus("Erreur d'authentification")
          setTimeout(() => router.push("/"), 3000)
          return
        }

        if (session?.user) {
          console.log("✅ Utilisateur connecté:", session.user.email)
          setStatus("Connexion réussie ! Configuration du compte...")

          const user = {
            id: session.user.id,
            email: session.user.email!,
          }

          try {
            // Créer ou mettre à jour l'utilisateur dans notre table
            const { error: userError } = await supabase
              .from("users")
              .upsert({ email: user.email, updated_at: new Date().toISOString() }, { onConflict: "email" })

            if (userError) {
              console.warn("⚠️ Erreur création utilisateur:", userError)
            }

            // Définir le contexte utilisateur
            await setUserContext(user.email)

            // Sauvegarder l'utilisateur connecté
            setCurrentUser(user)

            setStatus("Redirection vers l'application...")

            // Rediriger vers la page principale
            setTimeout(() => {
              router.push("/")
            }, 1000)
          } catch (setupError) {
            console.error("⚠️ Erreur configuration utilisateur:", setupError)
            // Continuer quand même vers l'application
            setCurrentUser(user)
            setTimeout(() => {
              router.push("/")
            }, 1000)
          }
        } else {
          console.log("❌ Aucune session trouvée")
          setStatus("Aucune session trouvée")
          setTimeout(() => router.push("/"), 2000)
        }
      } catch (error) {
        console.error("💥 Erreur callback:", error)
        setStatus("Erreur inattendue")
        setTimeout(() => router.push("/"), 3000)
      }
    }

    // Attendre un peu pour que Supabase traite l'URL
    const timer = setTimeout(handleAuthCallback, 500)

    return () => clearTimeout(timer)
  }, [router])

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-pink-50 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center space-y-4">
          <Baby className="h-16 w-16 text-blue-500 dark:text-blue-400 mx-auto animate-bounce" />
          <div className="space-y-2">
            <p className="text-gray-600 dark:text-gray-300 text-lg font-medium">{status}</p>
            <div className="flex justify-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
