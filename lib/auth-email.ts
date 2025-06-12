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

export const logout = () => {
  if (typeof window === "undefined") return

  try {
    localStorage.removeItem("baby-tracker-user")
    localStorage.removeItem("baby-tracker-auth-email")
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
export const requestAuthCode = async (email: string): Promise<{ success: boolean; error?: string; code?: string }> => {
  try {
    // Valider l'email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return { success: false, error: "Format d'email invalide" }
    }

    const normalizedEmail = email.trim().toLowerCase()

    // Appeler la fonction pour générer le code
    const { data, error } = await supabase.rpc("generate_auth_code", {
      p_email: normalizedEmail,
    })

    if (error) {
      console.error("Error generating auth code:", error)
      return { success: false, error: "Erreur lors de la génération du code" }
    }

    if (!data || data.length === 0) {
      return { success: false, error: "Aucune réponse du serveur" }
    }

    const result = data[0]
    if (!result.success) {
      return { success: false, error: result.message }
    }

    // Sauvegarder l'email temporairement
    localStorage.setItem("baby-tracker-auth-email", normalizedEmail)

    // En développement, retourner le code pour les tests
    // En production, le code serait envoyé par email
    return {
      success: true,
      code: result.code, // À supprimer en production
    }
  } catch (error) {
    console.error("Request auth code error:", error)
    return { success: false, error: "Erreur de connexion" }
  }
}

// Fonction pour vérifier le code d'authentification
export const verifyAuthCode = async (email: string, code: string): Promise<{ success: boolean; error?: string }> => {
  try {
    const normalizedEmail = email.trim().toLowerCase()

    // Appeler la fonction pour vérifier le code
    const { data, error } = await supabase.rpc("verify_auth_code", {
      p_email: normalizedEmail,
      p_code: code.trim(),
    })

    if (error) {
      console.error("Error verifying auth code:", error)
      return { success: false, error: "Erreur lors de la vérification du code" }
    }

    if (!data || data.length === 0) {
      return { success: false, error: "Aucune réponse du serveur" }
    }

    const result = data[0]
    if (!result.success) {
      return { success: false, error: result.message }
    }

    // Définir le contexte utilisateur
    await setUserContext(normalizedEmail)

    // Sauvegarder l'utilisateur connecté
    setCurrentUser({ email: normalizedEmail })

    // Nettoyer l'email temporaire
    localStorage.removeItem("baby-tracker-auth-email")

    return { success: true }
  } catch (error) {
    console.error("Verify auth code error:", error)
    return { success: false, error: "Erreur de vérification" }
  }
}

// Fonction pour récupérer l'email en cours d'authentification
export const getAuthEmail = (): string | null => {
  if (typeof window === "undefined") return null
  return localStorage.getItem("baby-tracker-auth-email")
}
