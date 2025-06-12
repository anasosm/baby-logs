"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Baby, Users, LogOut } from "lucide-react"
import { ThemeToggle } from "@/components/theme-toggle"
import AuthForm from "@/components/auth-form"
import { getCurrentUser, logout, setUserContext } from "@/lib/auth"
import { supabase } from "@/lib/supabase"

export default function HomePage() {
  const [joinCode, setJoinCode] = useState("")
  const [user, setUser] = useState<any>(null)
  const [userRooms, setUserRooms] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [debugInfo, setDebugInfo] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)
  const router = useRouter()

  useEffect(() => {
    setMounted(true)
    setUser(getCurrentUser())
  }, [])

  useEffect(() => {
    if (user && mounted) {
      loadUserRooms()
    }
  }, [user, mounted])

  const loadUserRooms = async () => {
    if (!user) return

    try {
      // Utiliser la fonction sécurisée pour récupérer les rooms
      const { data: rooms, error } = await supabase.rpc("get_room_with_data", {
        room_code: "",
        user_email: user.email,
      })
      console.log('rooms', rooms)
      if (error) {
        console.error("Error loading rooms with function:", error)
        // Fallback: essayer la méthode directe
        await setUserContext(user.email)
        const { data: directRooms } = await supabase
          .from("rooms")
          .select("*")
          .eq("owner_email", user.email)
          .order("created_at", { ascending: false })

        setUserRooms(directRooms || [])
      } else {
        setUserRooms(rooms || [])
      }
    } catch (error) {
      console.error("Error loading rooms:", error)
    }
  }

  const generateRoomCode = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
    let result = "ROOM-"
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return result
  }

  const createRoom = async () => {
    if (!user) return

    setIsLoading(true)
    setDebugInfo(null)

    try {
      const roomCode = generateRoomCode()
      console.log("Creating room with code:", roomCode)

      // Essayer d'abord avec la fonction SQL
      try {
        const { data, error } = await supabase.rpc("create_room", {
          p_room_code: roomCode,
          p_owner_email: user.email,
        })

        if (error) throw error

        console.log("Room created with function:", data)

        // Attendre un peu pour que la base de données soit à jour
        await new Promise((resolve) => setTimeout(resolve, 500))

        // Vérifier que l'utilisateur peut accéder à la room avant de rediriger
        const { data: canAccess } = await supabase.rpc("can_access_room", {
          room_code: roomCode,
          user_email: user.email,
        })

        if (canAccess) {
          console.log("Access verified, redirecting to room")
          router.push(`/room/${roomCode}`)
        } else {
          setDebugInfo("Room créée mais accès non vérifié")
          // Essayer quand même la redirection
          setTimeout(() => router.push(`/room/${roomCode}`), 1000)
        }
        return
      } catch (functionError) {
        console.warn("Function approach failed, trying direct insert:", functionError)
        setDebugInfo("Fonction SQL non disponible, utilisation de l'insertion directe...")

        // Fallback: insertion directe avec gestion du contexte
        await setUserContext(user.email)

        const { data: newRoom, error: insertError } = await supabase
          .from("rooms")
          .insert([
            {
              code: roomCode,
              owner_email: user.email,
            },
          ])
          .select()
          .single()

        if (insertError) {
          console.error("Direct insert also failed:", insertError)
          throw insertError
        }

        console.log("Room created with direct insert:", newRoom)

        // Attendre un peu pour que la base de données soit à jour
        await new Promise((resolve) => setTimeout(resolve, 500))

        // Rediriger vers la room
        router.push(`/room/${roomCode}`)
      }
    } catch (error) {
      console.error("Error creating room:", error)

      // Afficher des informations de débogage
      try {
        const { data: contextData } = await supabase.rpc("debug_user_context")
        setDebugInfo(`Contexte utilisateur: ${contextData || "non défini"}. Erreur: ${error.message}`)
      } catch {
        setDebugInfo(`Erreur: ${error.message}`)
      }

      alert("Erreur lors de la création de la room")
    } finally {
      setIsLoading(false)
    }
  }

  const joinRoom = async () => {
    if (!joinCode.trim() || !user) return

    setIsLoading(true)
    try {
      const roomCodeUpper = joinCode.toUpperCase()

      // Vérifier l'accès à la room
      const { data: canAccess } = await supabase.rpc("can_access_room", {
        room_code: roomCodeUpper,
        user_email: user.email,
      })

      if (canAccess) {
        router.push(`/room/${roomCodeUpper}`)
      } else {
        // Essayer la méthode directe
        await setUserContext(user.email)
        const { data: room } = await supabase.from("rooms").select("*").eq("code", roomCodeUpper).single()

        if (room) {
          router.push(`/room/${roomCodeUpper}`)
        } else {
          alert("Code de room invalide ou accès non autorisé")
        }
      }
    } catch (error) {
      console.error("Error:", error)
      alert("Code de room invalide")
    } finally {
      setIsLoading(false)
    }
  }

  const handleLogout = () => {
    logout()
    setUser(null)
    setUserRooms([])
  }

  const handleAuthSuccess = () => {
    setUser(getCurrentUser())
  }

  if (!mounted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-pink-50 dark:from-gray-900 dark:to-gray-800 p-4">
        <div className="max-w-md mx-auto pt-20">
          <div className="flex justify-end mb-6">
            <ThemeToggle />
          </div>
          <div className="text-center">
            <div className="flex justify-center mb-4">
              <Baby className="h-16 w-16 text-blue-500 dark:text-blue-400" />
            </div>
            <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100 mb-2">Baby Tracker</h1>
            <p className="text-gray-600 dark:text-gray-300">Chargement...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-pink-50 dark:from-gray-900 dark:to-gray-800 p-4">
        <div className="max-w-md mx-auto pt-20">
          <div className="flex justify-end mb-6">
            <ThemeToggle />
          </div>

          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <Baby className="h-16 w-16 text-blue-500 dark:text-blue-400" />
            </div>
            <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100 mb-2">Baby Tracker</h1>
            <p className="text-gray-600 dark:text-gray-300">Suivez les activités de votre bébé en famille</p>
          </div>

          <AuthForm onSuccess={handleAuthSuccess} />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-pink-50 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="max-w-md mx-auto pt-20">
        {/* Header with user info */}
        <div className="flex justify-between items-center mb-6">
          <div className="text-sm text-gray-600 dark:text-gray-300">
            Connecté: <span className="font-medium">{user.email}</span>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={handleLogout} className="dark:text-gray-100">
              <LogOut className="h-4 w-4" />
            </Button>
            <ThemeToggle />
          </div>
        </div>

        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <Baby className="h-16 w-16 text-blue-500 dark:text-blue-400" />
          </div>
          <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100 mb-2">Baby Tracker</h1>
          <p className="text-gray-600 dark:text-gray-300">Suivez les activités de votre bébé en famille</p>
        </div>

        {debugInfo && (
          <div className="mb-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 text-yellow-800 dark:text-yellow-200 text-sm rounded">
            {debugInfo}
          </div>
        )}

        <div className="space-y-4">
          {/* User's existing rooms */}
          {userRooms.length > 0 && (
            <Card className="dark:bg-gray-800 dark:border-gray-700">
              <CardHeader>
                <CardTitle className="dark:text-gray-100">Mes Baby Rooms</CardTitle>
                <CardDescription className="dark:text-gray-300">
                  Cliquez pour accéder à vos rooms existantes
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {userRooms.map((room) => (
                  <Button
                    key={room.room_id || room.id}
                    variant="outline"
                    className="w-full justify-start dark:border-gray-600 dark:text-gray-100 dark:hover:bg-gray-700"
                    onClick={() => router.push(`/room/${room.room_code_out || room.code}`)}
                  >
                    <Baby className="h-4 w-4 mr-2" />
                    {room.room_code_out || room.code}
                    <span className="ml-auto text-xs text-gray-500">
                      {new Date(room.created_at).toLocaleDateString("fr-FR")}
                    </span>
                  </Button>
                ))}
              </CardContent>
            </Card>
          )}

          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 dark:text-gray-100">
                <Baby className="h-5 w-5" />
                Créer une Baby Room
              </CardTitle>
              <CardDescription className="dark:text-gray-300">
                Créez une nouvelle room et obtenez un code à partager
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={createRoom} className="w-full" size="lg" disabled={isLoading}>
                {isLoading ? "Création..." : "Créer une room"}
              </Button>
            </CardContent>
          </Card>

          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 dark:text-gray-100">
                <Users className="h-5 w-5" />
                Rejoindre une Baby Room
              </CardTitle>
              <CardDescription className="dark:text-gray-300">
                Entrez le code de la room pour la rejoindre
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input
                placeholder="Ex: ROOM-ABC123"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                className="text-center font-mono dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
              />
              <Button
                onClick={joinRoom}
                variant="outline"
                className="w-full dark:border-gray-600 dark:text-gray-100 dark:hover:bg-gray-700"
                size="lg"
                disabled={!joinCode.trim() || isLoading}
              >
                {isLoading ? "Connexion..." : "Rejoindre"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
