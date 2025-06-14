"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Mail, CheckCircle, AlertCircle } from "lucide-react"
import { sendMagicLink } from "@/lib/auth-magic-link"
import { useTranslations } from "@/lib/i18n"

interface AuthFormMagicLinkProps {
  onSuccess?: () => void
}

export default function AuthFormMagicLink({ onSuccess }: AuthFormMagicLinkProps) {
  const [email, setEmail] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [step, setStep] = useState<"email" | "sent">("email")
  const [error, setError] = useState<string | null>(null)
  const { t } = useTranslations()

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return

    setIsLoading(true)
    setError(null)

    try {
      console.log("📧 Envoi Magic Link pour:", email)

      const result = await sendMagicLink(email.trim())

      if (result.success) {
        console.log("✅ Magic Link envoyé avec succès")
        setStep("sent")
      } else {
        console.error("❌ Erreur envoi Magic Link:", result.error)
        setError(result.error || "Erreur lors de l'envoi du lien")
      }
    } catch (error) {
      console.error("💥 Erreur inattendue:", error)
      setError("Erreur de connexion")
    } finally {
      setIsLoading(false)
    }
  }

  const handleBackToEmail = () => {
    setStep("email")
    setError(null)
  }

  if (step === "sent") {
    return (
      <Card className="w-full dark:bg-gray-800 dark:border-gray-700">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <CheckCircle className="h-12 w-12 text-green-500" />
          </div>
          <CardTitle className="dark:text-gray-100">Lien envoyé !</CardTitle>
          <CardDescription className="dark:text-gray-300">
            Nous avons envoyé un lien magique à <strong>{email}</strong>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center text-sm text-gray-600 dark:text-gray-400">
            <p>Cliquez sur le lien dans votre email pour vous connecter.</p>
            <p className="mt-2">Le lien expire dans 1 heure.</p>
          </div>

          <div className="flex flex-col gap-2">
            <Button variant="outline" onClick={handleBackToEmail} className="w-full">
              Utiliser un autre email
            </Button>
            <Button
              variant="ghost"
              onClick={() => handleEmailSubmit({ preventDefault: () => {} } as any)}
              disabled={isLoading}
              className="w-full text-sm"
            >
              {isLoading ? "Envoi..." : "Renvoyer le lien"}
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="w-full dark:bg-gray-800 dark:border-gray-700">
      <CardHeader className="text-center">
        <div className="flex justify-center mb-4">
          <Mail className="h-12 w-12 text-blue-500 dark:text-blue-400" />
        </div>
        <CardTitle className="dark:text-gray-100">Connexion par lien magique</CardTitle>
        <CardDescription className="dark:text-gray-300">
          Entrez votre email pour recevoir un lien de connexion
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleEmailSubmit} className="space-y-4">
          <div className="space-y-2">
            <Input
              type="email"
              placeholder="votre@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
              required
              disabled={isLoading}
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-200 text-sm rounded border border-red-200 dark:border-red-800">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <Button type="submit" className="w-full" disabled={isLoading || !email.trim()}>
            {isLoading ? "Envoi en cours..." : "Envoyer le lien magique"}
          </Button>
        </form>

        <div className="mt-4 text-center text-xs text-gray-500 dark:text-gray-400">
          <p>Un compte sera créé automatiquement si nécessaire.</p>
        </div>
      </CardContent>
    </Card>
  )
}
