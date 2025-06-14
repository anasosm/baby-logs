"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"

export default function AuthCallbackPage() {
  const router = useRouter()

  useEffect(() => {
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error("Erreur de session :", error.message)
        router.push("/login")
      } else if (data.session) {
        router.push("/") // ou dashboard si tu veux
      }
    })
  }, [router])

  return (
    <div className="p-8 text-center">
      <p>Connexion en cours...</p>
    </div>
  )
}
