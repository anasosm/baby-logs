"use client"

import type React from "react"
import type { ReactElement } from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Mail, Loader2, CheckCircle } from "lucide-react"
import { sendMagicLink } from "@/lib/auth-magic-link"
import { useT } from "@/lib/i18n"

interface AuthFormMagicLinkProps {
  onSuccess?: () => void
}

export default function AuthFormMagicLink({ onSuccess }: AuthFormMagicLinkProps): ReactElement {
  const [email, setEmail] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [linkSent, setLinkSent] = useState(false)
  const t = useT()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")

    const result = await sendMagicLink(email.trim().toLowerCase())

    if (result.success) {
      setLinkSent(true)
      if (onSuccess) {
        onSuccess()
      }
    } else {
      setError(result.error || "Erreur lors de l'envoi du lien")
    }

    setIsLoading(false)
  }

  const handleResend = async () => {
    setIsLoading(true)
    setError("")

    const result = await sendMagicLink(email)

    if (result.success) {
      setError("")
    } else {
      setError(result.error || "Erreur lors du renvoi du lien")
    }

    setIsLoading(false)
  }

  if (linkSent) {
    return (
      <div className="space-y-4">
        <Card className="w-full max-w-md mx-auto dark:bg-gray-800 dark:border-gray-700">
          <CardHeader className="text-center">
            <CardTitle className="flex items-center justify-center gap-2 dark:text-gray-100">
              <CheckCircle className="h-5 w-5 text-green-500" />
              Lien envoyé !
            </CardTitle>
            <CardDescription className="dark:text-gray-300">
              Vérifiez votre boîte mail à <strong>{email}</strong>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm text-gray-600 dark:text-gray-300 text-center">
              <p>Cliquez sur le lien dans l'email pour vous connecter.</p>
              <p className="mt-2">Le lien expire dans 1 heure.</p>
            </div>

            {error && (
              <div className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 p-3 rounded">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleResend}
                disabled={isLoading}
                className="w-full dark:border-gray-600 dark:text-gray-100 dark:hover:bg-gray-700"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Renvoi...
                  </>
                ) : (
                  "Renvoyer le lien"
                )}
              </Button>

              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setLinkSent(false)
                  setEmail("")
                  setError("")
                }}
                className="w-full dark:text-gray-100"
              >
                Utiliser un autre email
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Version du site */}
        <div className="text-center">
          <p className="text-xs text-gray-400 dark:text-gray-500">Baby Activity Lite v5.7</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <Card className="w-full max-w-md mx-auto dark:bg-gray-800 dark:border-gray-700">
        <CardHeader className="text-center">
          <CardTitle className="flex items-center justify-center gap-2 dark:text-gray-100">
            <Mail className="h-5 w-5" />
            {t("login")}
          </CardTitle>
          <CardDescription className="dark:text-gray-300">
            Entrez votre email pour recevoir un lien de connexion
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="email" className="dark:text-gray-200">
                {t("email")}
              </Label>
              <Input
                id="email"
                type="email"
                placeholder={t("email-placeholder")}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isLoading}
                className="dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
              />
            </div>

            {error && (
              <div className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 p-3 rounded">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={isLoading || !email.trim()}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Envoi du lien...
                </>
              ) : (
                "Envoyer le lien magique"
              )}
            </Button>
          </form>

          <p className="text-xs text-gray-500 dark:text-gray-400 mt-4 text-center">
            Un lien de connexion sécurisé sera envoyé à votre adresse email
          </p>
        </CardContent>
      </Card>

      {/* Version du site */}
      <div className="text-center">
        <p className="text-xs text-gray-400 dark:text-gray-500">Baby Activity Lite v5.7</p>
      </div>
    </div>
  )
}
