"use client"

import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { setCurrentUser, setUserContext } from "@/lib/auth-magic-link"
import { Baby } from "lucide-react"

export default function AuthCallbackPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [status, setStatus] = useState("Connexion en cours...")

  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        setStatus("Vérification du lien magique...")

        // Récupérer les paramètres de l'URL
        const token_hash = searchParams.get("token_hash")
        const type = searchParams.get("type")
        const next = searchParams.get("next") || "/"

        console.log("🔗 Paramètres callback:", { token_hash, type, next })

        if (token_hash && type) {
          // Vérifier le token avec Supabase
          const { data, error } = await supabase.auth.verifyOtp({
            token_hash,
            type: type as any,
          })

          if (error) {
            console.error("❌ Erreur vérification OTP:", error)
            setStatus("Erreur : " + error.message)
            setTimeout(() => router.push("/"), 3000)
            return
          }

          if (data.user) {
            console.log("✅ Utilisateur connecté:", data.user.email)
            setStatus("Connexion réussie ! Redirection...")

            const user = {
              id: data.user.id,
              email: data.user.email!,
            }

            // Créer ou mettre à jour l'utilisateur dans notre table
            try {
              await supabase
                .from("users")
                .upsert({ email: user.email, updated_at: new Date().toISOString() }, { onConflict: "email" })
            } catch (userError) {
              console.warn("⚠️ Erreur création utilisateur:", userError)
            }

            // Définir le contexte utilisateur
            await setUserContext(user.email)

            // Sauvegarder l'utilisateur connecté
            setCurrentUser(user)

            // Rediriger vers la page principale
            router.push(next)
            return
          }
        }

        // Si pas de paramètres, vérifier la session existante
        setStatus("Vérification de la session...")
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession()

        if (sessionError) {
          console.error("❌ Erreur session:", sessionError)
          setStatus("Erreur de session")
          setTimeout(() => router.push("/"), 3000)
          return
        }

        if (session?.user) {
          console.log("✅ Session existante trouvée:", session.user.email)
          setStatus("Session trouvée ! Redirection...")

          const user = {
            id: session.user.id,
            email: session.user.email!,
          }

          // Créer ou mettre à jour l'utilisateur dans notre table
          try {
            await supabase
              .from("users")
              .upsert({ email: user.email, updated_at: new Date().toISOString() }, { onConflict: "email" })
          } catch (userError) {
            console.warn("⚠️ Erreur création utilisateur:", userError)
          }

          // Définir le contexte utilisateur
          await setUserContext(user.email)

          // Sauvegarder l'utilisateur connecté
          setCurrentUser(user)

          // Rediriger vers la page principale
          router.push("/")
          return
        }

        // Aucune session trouvée
        console.log("❌ Aucune session trouvée")
        setStatus("Aucune session trouvée. Redirection...")
        setTimeout(() => router.push("/"), 2000)
      } catch (error) {
        console.error("💥 Erreur callback:", error)
        setStatus("Erreur inattendue : " + error.message)
        setTimeout(() => router.push("/"), 3000)
      }
    }

    handleAuthCallback()
  }, [router, searchParams])

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-pink-50 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Baby className="h-16 w-16 text-blue-500 dark:text-blue-400 mx-auto mb-4 animate-pulse" />
          <p className="text-gray-600 dark:text-gray-300 text-lg">{status}</p>
          <div className="mt-4">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          </div>
        </div>
      </div>
    </div>
  )
}
