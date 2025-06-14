"use client"

import type React from "react"

import type { ReactElement } from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Mail, Loader2, ArrowLeft, Shield } from "lucide-react"
import { requestAuthCode, verifyAuthCode, getAuthEmail } from "@/lib/auth-email"
import { useT } from "@/lib/i18n"

interface AuthFormEmailProps {
  onSuccess: () => void
}

export default function AuthFormEmail({ onSuccess }: AuthFormEmailProps): ReactElement {
  const [step, setStep] = useState<"email" | "code">("email")
  const [email, setEmail] = useState("")
  const [code, setCode] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [devCode, setDevCode] = useState("") // Pour le développement
  const t = useT()

  // Vérifier s'il y a un email en cours d'authentification au montage du composant
  useEffect(() => {
    const authEmail = getAuthEmail()
    if (authEmail) {
      setEmail(authEmail)
      setStep("code")
    }
  }, [])

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")

    const result = await requestAuthCode(email.trim().toLowerCase())

    if (result.success) {
      setStep("code")
      // En développement, afficher le code généré
      if (result.devCode) {
        setDevCode(result.devCode)
        console.log("🔑 Code de développement:", result.devCode)
      }
    } else {
      setError(result.error || "Erreur lors de l'envoi du code")
    }

    setIsLoading(false)
  }

  const handleCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")

    const result = await verifyAuthCode(email, code)

    if (result.success) {
      onSuccess()
    } else {
      setError(result.error || "Code invalide")
    }

    setIsLoading(false)
  }

  const handleBackToEmail = () => {
    setStep("email")
    setCode("")
    setError("")
    setDevCode("")
  }

  const handleResendCode = async () => {
    setIsLoading(true)
    setError("")
    setCode("")

    const result = await requestAuthCode(email)

    if (result.success) {
      // En développement, afficher le nouveau code généré
      if (result.devCode) {
        setDevCode(result.devCode)
        console.log("🔑 Nouveau code de développement:", result.devCode)
      }
      setError("")
    } else {
      setError(result.error || "Erreur lors du renvoi du code")
    }

    setIsLoading(false)
  }

  if (step === "email") {
    return (
      <div className="space-y-4">
        <Card className="w-full max-w-md mx-auto dark:bg-gray-800 dark:border-gray-700">
          <CardHeader className="text-center">
            <CardTitle className="flex items-center justify-center gap-2 dark:text-gray-100">
              <Mail className="h-5 w-5" />
              {t("login")}
            </CardTitle>
            <CardDescription className="dark:text-gray-300">
              Entrez votre email pour recevoir un code de connexion
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleEmailSubmit} className="space-y-4">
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
                    Envoi du code...
                  </>
                ) : (
                  "Envoyer le code"
                )}
              </Button>
            </form>

            <p className="text-xs text-gray-500 dark:text-gray-400 mt-4 text-center">
              Un code de vérification sera envoyé à votre adresse email
            </p>
          </CardContent>
        </Card>

        {/* Version du site */}
        <div className="text-center">
          <p className="text-xs text-gray-400 dark:text-gray-500">Baby Tracker v1.3.0</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <Card className="w-full max-w-md mx-auto dark:bg-gray-800 dark:border-gray-700">
        <CardHeader className="text-center">
          <CardTitle className="flex items-center justify-center gap-2 dark:text-gray-100">
            <Shield className="h-5 w-5" />
            Code de vérification
          </CardTitle>
          <CardDescription className="dark:text-gray-300">
            Entrez le code reçu à <strong>{email}</strong>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCodeSubmit} className="space-y-4">
            <div>
              <Label htmlFor="code" className="dark:text-gray-200">
                Code de vérification
              </Label>
              <Input
                id="code"
                type="text"
                placeholder="123456"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                required
                disabled={isLoading}
                className="text-center text-2xl font-mono tracking-widest dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                maxLength={6}
                autoComplete="one-time-code"
              />
            </div>

            {/* Affichage du code en développement */}
            {devCode && (
              <div className="text-sm bg-yellow-50 dark:bg-yellow-900/20 text-yellow-800 dark:text-yellow-200 p-3 rounded border border-yellow-200 dark:border-yellow-800">
                <strong>Code de développement:</strong> {devCode}
                <br />
                <span className="text-xs">
                  {process.env.RESEND_API_KEY
                    ? "Email envoyé + code affiché"
                    : "Resend non configuré - code affiché uniquement"}
                </span>
              </div>
            )}

            {error && (
              <div className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 p-3 rounded">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <Button type="submit" className="w-full" disabled={isLoading || code.length !== 6}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Vérification...
                  </>
                ) : (
                  "Vérifier le code"
                )}
              </Button>

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleBackToEmail}
                  disabled={isLoading}
                  className="flex-1 dark:border-gray-600 dark:text-gray-100 dark:hover:bg-gray-700"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Retour
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={handleResendCode}
                  disabled={isLoading}
                  className="flex-1 dark:border-gray-600 dark:text-gray-100 dark:hover:bg-gray-700"
                >
                  Renvoyer
                </Button>
              </div>
            </div>
          </form>

          <p className="text-xs text-gray-500 dark:text-gray-400 mt-4 text-center">Le code expire dans 10 minutes</p>
        </CardContent>
      </Card>

      {/* Version du site */}
      <div className="text-center">
        <p className="text-xs text-gray-400 dark:text-gray-500">Baby Tracker v1.3.0</p>
      </div>
    </div>
  )
}
