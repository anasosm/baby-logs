"use client"

import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2, CheckCircle, XCircle } from "lucide-react"
import { verifyMagicLink } from "@/lib/auth-magic-link"

export default function AuthCallback() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading")
  const [message, setMessage] = useState("")

  useEffect(() => {
    const handleCallback = async () => {
      try {
        const token_hash = searchParams.get("token_hash")
        const type = searchParams.get("type")

        if (!token_hash || !type) {
          setStatus("error")
          setMessage("Paramètres manquants dans l'URL")
          return
        }

        const result = await verifyMagicLink(token_hash, type)

        if (result.success) {
          setStatus("success")
          setMessage("Connexion réussie ! Redirection...")

          // Rediriger vers la page d'accueil après 2 secondes
          setTimeout(() => {
            router.push("/")
          }, 2000)
        } else {
          setStatus("error")
          setMessage(result.error || "Erreur lors de la vérification")
        }
      } catch (error) {
        console.error("Auth callback error:", error)
        setStatus("error")
        setMessage("Erreur inattendue")
      }
    }

    handleCallback()
  }, [searchParams, router])

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-pink-50 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="max-w-md mx-auto pt-20">
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader className="text-center">
            <CardTitle className="flex items-center justify-center gap-2 dark:text-gray-100">
              {status === "loading" && <Loader2 className="h-5 w-5 animate-spin" />}
              {status === "success" && <CheckCircle className="h-5 w-5 text-green-500" />}
              {status === "error" && <XCircle className="h-5 w-5 text-red-500" />}

              {status === "loading" && "Vérification..."}
              {status === "success" && "Connexion réussie !"}
              {status === "error" && "Erreur de connexion"}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-gray-600 dark:text-gray-300">{message}</p>

            {status === "error" && (
              <div className="mt-4">
                <button onClick={() => router.push("/")} className="text-blue-600 dark:text-blue-400 hover:underline">
                  Retour à l'accueil
                </button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
