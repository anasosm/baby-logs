"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { setCurrentUser, setUserContext } from "@/lib/auth-magic-link"
import { Baby } from "lucide-react"

export default function AuthCallbackPage() {
  const router = useRouter()
  const [status, setStatus] = useState("Traitement de l'authentification...")

  useEffect(() => {
    let mounted = true

    const handleAuthCallback = async () => {
      try {
        console.log("🔗 URL actuelle:", window.location.href)
        console.log("🔗 Hash:", window.location.hash)

        setStatus("Vérification des tokens...")

        // Vérifier s'il y a des tokens dans l'URL
        const hashParams = new URLSearchParams(window.location.hash.substring(1))
        const accessToken = hashParams.get("access_token")
        const refreshToken = hashParams.get("refresh_token")

        console.log("🔑 Access token présent:", !!accessToken)
        console.log("🔑 Refresh token présent:", !!refreshToken)

        if (accessToken) {
          setStatus("Tokens trouvés, configuration de la session...")

          // Définir la session avec les tokens
          const { data, error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken || "",
          })

          if (error) {
            console.error("❌ Erreur setSession:", error)
            setStatus("Erreur lors de la configuration de la session")
            setTimeout(() => router.push("/"), 3000)
            return
          }

          if (data.user) {
            console.log("✅ Session configurée pour:", data.user.email)
            setStatus("Session configurée ! Finalisation...")

            const user = {
              id: data.user.id,
              email: data.user.email!,
            }

            try {
              // Créer ou mettre à jour l'utilisateur dans notre table
              await supabase
                .from("users")
                .upsert({ email: user.email, updated_at: new Date().toISOString() }, { onConflict: "email" })

              // Définir le contexte utilisateur
              await setUserContext(user.email)

              // Sauvegarder l'utilisateur connecté
              setCurrentUser(user)

              setStatus("Redirection vers l'application...")

              // Nettoyer l'URL et rediriger
              if (mounted) {
                window.history.replaceState({}, document.title, "/")
                setTimeout(() => {
                  router.push("/")
                }, 1000)
              }
            } catch (setupError) {
              console.error("⚠️ Erreur configuration:", setupError)
              // Continuer quand même
              setCurrentUser(user)
              if (mounted) {
                window.history.replaceState({}, document.title, "/")
                setTimeout(() => {
                  router.push("/")
                }, 1000)
              }
            }
          }
        } else {
          // Pas de tokens dans l'URL, essayer getSession
          setStatus("Vérification de la session existante...")

          const {
            data: { session },
            error,
          } = await supabase.auth.getSession()

          console.log("📋 Session récupérée:", session?.user?.email)

          if (error) {
            console.error("❌ Erreur getSession:", error)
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

            try {
              await supabase
                .from("users")
                .upsert({ email: user.email, updated_at: new Date().toISOString() }, { onConflict: "email" })

              await setUserContext(user.email)
              setCurrentUser(user)

              if (mounted) {
                setTimeout(() => {
                  router.push("/")
                }, 1000)
              }
            } catch (setupError) {
              console.error("⚠️ Erreur configuration:", setupError)
              setCurrentUser(user)
              if (mounted) {
                setTimeout(() => {
                  router.push("/")
                }, 1000)
              }
            }
          } else {
            console.log("❌ Aucune session trouvée")
            setStatus("Aucune session trouvée")
            setTimeout(() => router.push("/"), 2000)
          }
        }
      } catch (error) {
        console.error("💥 Erreur callback:", error)
        setStatus("Erreur inattendue")
        setTimeout(() => router.push("/"), 3000)
      }
    }

    // Écouter les changements d'authentification
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log("🔄 Auth state change:", event, session?.user?.email)

      if (event === "SIGNED_IN" && session?.user && mounted) {
        console.log("✅ Connexion détectée via onAuthStateChange")
        setStatus("Connexion détectée ! Configuration...")

        const user = {
          id: session.user.id,
          email: session.user.email!,
        }

        try {
          await supabase
            .from("users")
            .upsert({ email: user.email, updated_at: new Date().toISOString() }, { onConflict: "email" })

          await setUserContext(user.email)
          setCurrentUser(user)

          setStatus("Redirection...")
          setTimeout(() => {
            router.push("/")
          }, 1000)
        } catch (setupError) {
          console.error("⚠️ Erreur configuration:", setupError)
          setCurrentUser(user)
          setTimeout(() => {
            router.push("/")
          }, 1000)
        }
      }
    })

    // Démarrer le processus après un court délai
    const timer = setTimeout(handleAuthCallback, 1000)

    return () => {
      mounted = false
      clearTimeout(timer)
      subscription.unsubscribe()
    }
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
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-4">
            <p>Si cette page ne se charge pas, vérifiez la console pour plus d'informations</p>
            <button
              onClick={() => (window.location.href = "/")}
              className="mt-2 text-blue-500 hover:text-blue-700 underline"
            >
              Retour à l'accueil
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
