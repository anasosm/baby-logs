"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"

export default function AuthCallbackPage() {
  const router = useRouter()

  useEffect(() => {
    const { data: listener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_IN" && session) {
        router.push("/") // ✅ redirige une fois connecté
      }
    })

    // 🔁 Appel manuel pour s'assurer que la session est bien restaurée depuis le hash
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error("Erreur session:", error.message)
        router.push("/login")
      } else if (data.session) {
        router.push("/")
      }
    })

    return () => {
      listener.subscription.unsubscribe()
    }
  }, [router])

  return (
    <div className="p-8 text-center">
      <p>Connexion en cours...</p>
    </div>
  )
}
