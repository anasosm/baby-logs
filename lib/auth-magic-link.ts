"use client"

import { supabase } from "./supabase"

export interface User {
  id: string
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
  try {
    console.log("🚪 Déconnexion en cours...")

    // Déconnexion Supabase
    const { error } = await supabase.auth.signOut()

    if (error) {
      console.error("Erreur lors de la déconnexion Supabase:", error)
    }

    // Nettoyer le localStorage de toute façon
    if (typeof window !== "undefined") {
      localStorage.removeItem("baby-tracker-user")
      localStorage.clear() // Nettoyer tout le localStorage pour être sûr
    }

    console.log("✅ Déconnexion terminée")
  } catch (error) {
    console.error("Error during logout:", error)

    // Nettoyer le localStorage même en cas d'erreur
    if (typeof window !== "undefined") {
      localStorage.removeItem("baby-tracker-user")
      localStorage.clear()
    }
  }
}

export const setUserContext = async (email: string) => {
  try {
    await supabase.rpc("set_user_context", { user_email: email })
  } catch (error) {
    console.error("Error setting user context:", error)
  }
}

// Fonction pour envoyer un Magic Link
export const sendMagicLink = async (email: string): Promise<{ success: boolean; error?: string }> => {
  try {
    // Valider l'email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return { success: false, error: "Format d'email invalide" }
    }

    const normalizedEmail = email.trim().toLowerCase()

    console.log("📧 Envoi Magic Link vers:", normalizedEmail)
    console.log("🔗 URL de redirection:", `${window.location.origin}/auth/callback`)

    // Envoyer le Magic Link via Supabase Auth
    const { error } = await supabase.auth.signInWithOtp({
      email: normalizedEmail,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        shouldCreateUser: true,
      },
    })

    if (error) {
      console.error("❌ Erreur envoi Magic Link:", error)
      return { success: false, error: error.message || "Erreur lors de l'envoi du lien" }
    }

    console.log("✅ Magic Link envoyé avec succès")
    return { success: true }
  } catch (error) {
    console.error("💥 Erreur inattendue:", error)
    return { success: false, error: "Erreur de connexion" }
  }
}

// Fonction pour vérifier le token Magic Link
export const verifyMagicLink = async (
  token_hash: string,
  type: string,
): Promise<{ success: boolean; error?: string; user?: User }> => {
  try {
    const { data, error } = await supabase.auth.verifyOtp({
      token_hash,
      type: type as any,
    })

    if (error) {
      console.error("Error verifying magic link:", error)
      return { success: false, error: error.message || "Lien invalide ou expiré" }
    }

    if (!data.user) {
      return { success: false, error: "Aucun utilisateur trouvé" }
    }

    const user: User = {
      id: data.user.id,
      email: data.user.email!,
    }

    // Créer ou mettre à jour l'utilisateur dans notre table
    await createOrUpdateUser(user.email)

    // Définir le contexte utilisateur
    await setUserContext(user.email)

    // Sauvegarder l'utilisateur connecté
    setCurrentUser(user)

    return { success: true, user }
  } catch (error) {
    console.error("Verify magic link error:", error)
    return { success: false, error: "Erreur de vérification" }
  }
}

// Fonction pour créer ou mettre à jour l'utilisateur dans notre table
const createOrUpdateUser = async (email: string) => {
  try {
    const { error } = await supabase
      .from("users")
      .upsert({ email, updated_at: new Date().toISOString() }, { onConflict: "email" })

    if (error) {
      console.error("Error creating/updating user:", error)
    }
  } catch (error) {
    console.error("Error in createOrUpdateUser:", error)
  }
}

// Fonction pour écouter les changements d'authentification
export const onAuthStateChange = (callback: (user: User | null) => void) => {
  return supabase.auth.onAuthStateChange(async (event, session) => {
    console.log("🔄 Auth state changed:", event, session?.user?.email)

    if (event === "SIGNED_IN" && session?.user) {
      const user: User = {
        id: session.user.id,
        email: session.user.email!,
      }

      // Créer ou mettre à jour l'utilisateur dans notre table
      await createOrUpdateUser(user.email)

      // Définir le contexte utilisateur
      await setUserContext(user.email)

      // Sauvegarder l'utilisateur connecté
      setCurrentUser(user)

      callback(user)
    } else if (event === "SIGNED_OUT" || !session) {
      // Nettoyer le localStorage
      if (typeof window !== "undefined") {
        localStorage.removeItem("baby-tracker-user")
      }
      callback(null)
    }
  })
}

// Fonction pour récupérer la session actuelle
export const getCurrentSession = async () => {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession()
    return session
  } catch (error) {
    console.error("Error getting session:", error)
    return null
  }
}
