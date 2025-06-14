"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { setCurrentUser, setUserContext } from "@/lib/auth-magic-link"
import { Baby } from "lucide-react"

export default function AuthCallbackPage() {
  const router = useRouter()
  const [status, setStatus] = useState("Traitement de l'authentification...")
  const [logs, setLogs] = useState<string[]>([])

  const addLog = (message: string) => {
    console.log(message)
    setLogs((prev) => [...prev, `${new Date().toLocaleTimeString()}: ${message}`])
  }

  useEffect(() => {
    let mounted = true

    const handleAuthCallback = async () => {
      try {
        addLog("🔗 URL actuelle: " + window.location.href)
        addLog("🔗 Hash: " + window.location.hash)

        setStatus("Vérification des tokens...")

        // Vérifier s'il y a des tokens dans l'URL
        const hashParams = new URLSearchParams(window.location.hash.substring(1))
        const accessToken = hashParams.get("access_token")
        const refreshToken = hashParams.get("refresh_token")

        addLog("🔑 Access token présent: " + !!accessToken)
        addLog("🔑 Refresh token présent: " + !!refreshToken)

        if (accessToken) {
          setStatus("Tokens trouvés, configuration de la session...")
          addLog("📝 Configuration de la session avec les tokens...")

          // Définir la session avec les tokens
          const { data, error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken || "",
          })

          if (error) {
            addLog("❌ Erreur setSession: " + error.message)
            setStatus("Erreur lors de la configuration de la session")
            setTimeout(() => router.push("/"), 3000)
            return
          }

          if (data.user) {
            addLog("✅ Session configurée pour: " + data.user.email)
            setStatus("Session configurée ! Finalisation...")

            const user = {
              id: data.user.id,
              email: data.user.email!,
            }

            await processUserSetup(user, mounted, router, addLog, setStatus)
          }
        } else {
          // Pas de tokens dans l'URL, essayer getSession
          setStatus("Vérification de la session existante...")
          addLog("🔍 Pas de tokens dans l'URL, vérification session existante...")

          const {
            data: { session },
            error,
          } = await supabase.auth.getSession()

          addLog("📋 Session récupérée: " + (session?.user?.email || "aucune"))

          if (error) {
            addLog("❌ Erreur getSession: " + error.message)
            setStatus("Erreur de session")
            setTimeout(() => router.push("/"), 3000)
            return
          }

          if (session?.user) {
            addLog("✅ Session existante trouvée: " + session.user.email)
            setStatus("Session trouvée ! Redirection...")

            const user = {
              id: session.user.id,
              email: session.user.email!,
            }

            await processUserSetup(user, mounted, router, addLog, setStatus)
          } else {
            addLog("❌ Aucune session trouvée")
            setStatus("Aucune session trouvée")
            setTimeout(() => router.push("/"), 2000)
          }
        }
      } catch (error) {
        addLog("💥 Erreur callback: " + error.message)
        setStatus("Erreur inattendue")
        setTimeout(() => router.push("/"), 3000)
      }
    }

    // Écouter les changements d'authentification
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      addLog("🔄 Auth state change: " + event + " - " + (session?.user?.email || "pas d'utilisateur"))

      if (event === "SIGNED_IN" && session?.user && mounted) {
        addLog("✅ Connexion détectée via onAuthStateChange")
        setStatus("Connexion détectée ! Configuration...")

        const user = {
          id: session.user.id,
          email: session.user.email!,
        }

        await processUserSetup(user, mounted, router, addLog, setStatus)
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

  // Fonction séparée pour le setup utilisateur avec logs détaillés
  const processUserSetup = async (user: any, mounted: boolean, router: any, addLog: Function, setStatus: Function) => {
    try {
      addLog("🏗️ Début du setup utilisateur pour: " + user.email)

      // Étape 1: Créer/mettre à jour l'utilisateur
      setStatus("Création du compte utilisateur...")
      addLog("📝 Création/mise à jour utilisateur dans la table users...")

      const { error: userError } = await supabase
        .from("users")
        .upsert({ email: user.email, updated_at: new Date().toISOString() }, { onConflict: "email" })

      if (userError) {
        addLog("⚠️ Erreur création utilisateur: " + userError.message)
        // Continuer quand même
      } else {
        addLog("✅ Utilisateur créé/mis à jour avec succès")
      }

      // Étape 2: Définir le contexte utilisateur
      setStatus("Configuration du contexte utilisateur...")
      addLog("🔧 Définition du contexte utilisateur...")

      try {
        await setUserContext(user.email)
        addLog("✅ Contexte utilisateur défini avec succès")
      } catch (contextError) {
        addLog("⚠️ Erreur contexte utilisateur: " + contextError.message)
        // Continuer quand même
      }

      // Étape 3: Sauvegarder l'utilisateur connecté
      setStatus("Sauvegarde de la session...")
      addLog("💾 Sauvegarde de l'utilisateur dans localStorage...")

      try {
        setCurrentUser(user)
        addLog("✅ Utilisateur sauvegardé dans localStorage")
      } catch (saveError) {
        addLog("⚠️ Erreur sauvegarde localStorage: " + saveError.message)
      }

      // Étape 4: Redirection
      setStatus("Redirection vers l'application...")
      addLog("🚀 Préparation de la redirection...")

      if (mounted) {
        // Nettoyer l'URL
        addLog("🧹 Nettoyage de l'URL...")
        window.history.replaceState({}, document.title, "/")

        addLog("➡️ Redirection dans 2 secondes...")
        setTimeout(() => {
          addLog("🎯 Redirection en cours...")
          router.push("/")
        }, 2000)
      }
    } catch (setupError) {
      addLog("💥 Erreur setup utilisateur: " + setupError.message)
      setStatus("Erreur de configuration")

      // Essayer quand même de sauvegarder l'utilisateur et rediriger
      try {
        setCurrentUser(user)
        addLog("🔄 Sauvegarde de secours réussie")
        if (mounted) {
          setTimeout(() => {
            router.push("/")
          }, 2000)
        }
      } catch (fallbackError) {
        addLog("💥 Erreur sauvegarde de secours: " + fallbackError.message)
        setTimeout(() => router.push("/"), 3000)
      }
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-pink-50 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center space-y-4 max-w-md">
          <Baby className="h-16 w-16 text-blue-500 dark:text-blue-400 mx-auto animate-bounce" />
          <div className="space-y-2">
            <p className="text-gray-600 dark:text-gray-300 text-lg font-medium">{status}</p>
            <div className="flex justify-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
            </div>
          </div>

          {/* Logs détaillés */}
          <div className="mt-6 p-4 bg-gray-100 dark:bg-gray-800 rounded-lg text-left max-h-60 overflow-y-auto">
            <h3 className="text-sm font-semibold mb-2 text-gray-700 dark:text-gray-300">Logs détaillés:</h3>
            <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
              {logs.map((log, index) => (
                <div key={index} className="font-mono">
                  {log}
                </div>
              ))}
            </div>
          </div>

          <div className="text-xs text-gray-500 dark:text-gray-400 mt-4">
            <button
              onClick={() => (window.location.href = "/")}
              className="mt-2 text-blue-500 hover:text-blue-700 underline"
            >
              Retour à l'accueil (forcer)
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
