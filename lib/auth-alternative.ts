"use client"

import { supabase } from "./supabase"

export interface User {
  email: string
}

export const getCurrentUser = (): User | null => {
  if (typeof window === "undefined") return null

  const userStr = localStorage.getItem("baby-tracker-user")
  return userStr ? JSON.parse(userStr) : null
}

export const setCurrentUser = (user: User) => {
  localStorage.setItem("baby-tracker-user", JSON.stringify(user))
}

export const logout = () => {
  localStorage.removeItem("baby-tracker-user")
}

export const setUserContext = async (email: string) => {
  try {
    await supabase.rpc("set_user_context", { user_email: email })
  } catch (error) {
    console.error("Error setting user context:", error)
  }
}

// Alternative implementation using the database function
export const loginOrRegisterWithFunction = async (email: string): Promise<{ success: boolean; error?: string }> => {
  try {
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return { success: false, error: "Format d'email invalide" }
    }

    const normalizedEmail = email.trim().toLowerCase()

    // Use the database function to handle login/registration
    const { data, error } = await supabase.rpc("login_or_register_user", { user_email: normalizedEmail })

    if (error) {
      console.error("Error in login_or_register_user:", error)
      return { success: false, error: "Erreur lors de la connexion" }
    }

    if (!data || data.length === 0) {
      return { success: false, error: "Erreur lors de la création du compte" }
    }

    // Set user context
    await setUserContext(normalizedEmail)

    // Set current user
    setCurrentUser({ email: normalizedEmail })

    return { success: true }
  } catch (error) {
    console.error("Login error:", error)
    return { success: false, error: "Erreur de connexion" }
  }
}

// Main function (using the safer approach)
export const loginOrRegister = loginOrRegisterWithFunction
