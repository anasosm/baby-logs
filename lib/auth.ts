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

export const loginOrRegister = async (email: string): Promise<{ success: boolean; error?: string }> => {
  try {
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return { success: false, error: "Format d'email invalide" }
    }

    const normalizedEmail = email.trim().toLowerCase()

    // Try to get existing user first (using maybeSingle to avoid exceptions)
    const { data: existingUser, error: selectError } = await supabase
      .from("users")
      .select("*")
      .eq("email", normalizedEmail)
      .maybeSingle()

    if (selectError) {
      console.error("Error checking existing user:", selectError)
      return { success: false, error: "Erreur lors de la vérification du compte" }
    }

    if (!existingUser) {
      // Create new user
      const { error: insertError } = await supabase.from("users").insert([{ email: normalizedEmail }])

      if (insertError) {
        // Check if it's a duplicate key error (user was created by another session)
        if (insertError.code === "23505") {
          // User already exists, continue with login
          console.log("User already exists, continuing with login")
        } else {
          console.error("Error creating user:", insertError)
          return { success: false, error: "Erreur lors de la création du compte" }
        }
      }
    }

    // Now set user context after user exists
    await setUserContext(normalizedEmail)

    // Set current user
    setCurrentUser({ email: normalizedEmail })

    return { success: true }
  } catch (error) {
    console.error("Login error:", error)
    return { success: false, error: "Erreur de connexion" }
  }
}
