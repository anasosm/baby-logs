"use client"

import { supabase } from "./supabase"

export interface User {
  email: string
}

export const getCurrentUser = (): User | null => {
  if (typeof window === "undefined") return null

  try {
    const userStr = localStorage.getItem("baby-tracker-user")
    return userStr ? JSON.parse(userStr) : null
  } catch (error) {
    console.error("Error getting current user:", error)
    return null
  }
}

export const setCurrentUser = (user: User) => {
  if (typeof window === "undefined") return

  try {
    localStorage.setItem("baby-tracker-user", JSON.stringify(user))
  } catch (error) {
    console.error("Error setting current user:", error)
  }
}

export const logout = async () => {
  if (typeof window === "undefined") return

  try {
    localStorage.removeItem("baby-tracker-user")
    localStorage.removeItem("baby-tracker-auth-email")
    localStorage.clear() // Nettoyer tout
  } catch (error) {
    console.error("Error during logout:", error)
  }
}

export const setUserContext = async (email: string) => {
  try {
    await supabase.rpc("set_user_context", { user_email: email })
  } catch (error) {
    console.error("Error setting user context:", error)
  }
}

// Fonction pour demander un code d'authentification
export const requestAuthCode = async (
  email: string,
): Promise<{ success: boolean; error?: string; devCode?: string }> => {
  try {
    // Valider l'email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return { success: false, error: "Format d'email invalide" }
    }

    const normalizedEmail = email.trim().toLowerCase()

    console.log("📧 Demande de code pour:", normalizedEmail)

    // Appeler notre API route pour générer et envoyer le code
    const response = await fetch("/api/auth/send-code", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email: normalizedEmail }),
    })

    // Vérifier si la réponse est du JSON valide
    let result
    try {
      const responseText = await response.text()
      console.log("📄 Réponse brute:", responseText.substring(0, 200) + "...")

      if (!responseText) {
        return { success: false, error: "Réponse vide du serveur" }
      }

      // Vérifier si c'est du HTML (erreur 500)
      if (responseText.trim().startsWith("<") || responseText.includes("Internal Server Error")) {
        console.error("❌ Réponse HTML reçue (erreur serveur)")
        return { success: false, error: "Erreur serveur interne" }
      }

      result = JSON.parse(responseText)
    } catch (parseError) {
      console.error("❌ Erreur parsing JSON:", parseError)
      return { success: false, error: "Réponse serveur invalide" }
    }

    if (!response.ok) {
      console.error("❌ Erreur API:", result.error)
      return { success: false, error: result.error || "Erreur lors de l'envoi du code" }
    }

    if (result.success) {
      // Sauvegarder l'email temporairement
      localStorage.setItem("baby-tracker-auth-email", normalizedEmail)
      console.log("✅ Code envoyé avec succès")

      // Retourner le code de développement si présent
      return {
        success: true,
        devCode: result.devCode, // Pour le mode développement
      }
    } else {
      return { success: false, error: result.error || "Erreur inconnue" }
    }
  } catch (error) {
    console.error("💥 Erreur request auth code:", error)
    return { success: false, error: "Erreur de connexion" }
  }
}

// Fonction pour vérifier le code d'authentification
export const verifyAuthCode = async (email: string, code: string): Promise<{ success: boolean; error?: string }> => {
  try {
    const normalizedEmail = email.trim().toLowerCase()

    console.log("🔍 Vérification du code pour:", normalizedEmail)

    // Utiliser l'API route pour la vérification
    const response = await fetch("/api/auth/verify-code", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email: normalizedEmail, code: code.trim() }),
    })

    let result
    try {
      const responseText = await response.text()
      console.log("📄 Réponse vérification:", responseText.substring(0, 200) + "...")

      if (!responseText || responseText.trim().startsWith("<")) {
        return { success: false, error: "Erreur serveur lors de la vérification" }
      }

      result = JSON.parse(responseText)
    } catch (parseError) {
      console.error("❌ Erreur parsing vérification:", parseError)
      return { success: false, error: "Réponse serveur invalide" }
    }

    if (!response.ok) {
      return { success: false, error: result.error || "Erreur lors de la vérification" }
    }

    if (result.success) {
      // Définir le contexte utilisateur
      await setUserContext(normalizedEmail)

      // Sauvegarder l'utilisateur connecté
      setCurrentUser({ email: normalizedEmail })

      // Nettoyer l'email temporaire
      localStorage.removeItem("baby-tracker-auth-email")

      console.log("✅ Authentification réussie")
      return { success: true }
    } else {
      return { success: false, error: result.error || "Code invalide" }
    }
  } catch (error) {
    console.error("💥 Erreur verify auth code:", error)
    return { success: false, error: "Erreur de vérification" }
  }
}

// Fonction pour récupérer l'email en cours d'authentification
export const getAuthEmail = (): string | null => {
  if (typeof window === "undefined") return null
  return localStorage.getItem("baby-tracker-auth-email")
}

// Fonction pour écouter les changements d'authentification (pour compatibilité)
export const onAuthStateChange = (callback: (user: User | null) => void) => {
  // Vérifier périodiquement si l'utilisateur a changé
  const checkUser = () => {
    const currentUser = getCurrentUser()
    callback(currentUser)
  }

  // Vérifier immédiatement
  checkUser()

  // Vérifier toutes les secondes (simple polling)
  const interval = setInterval(checkUser, 1000)

  return {
    data: {
      subscription: {
        unsubscribe: () => clearInterval(interval),
      },
    },
  }
}
