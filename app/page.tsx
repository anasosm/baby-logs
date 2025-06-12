"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Baby, Users, LogOut, RefreshCw, Trash2, AlertCircle, Bug, Crown, UserCheck } from "lucide-react"
import { ThemeToggle } from "@/components/theme-toggle"
import AuthForm from "@/components/auth-form"
import { getCurrentUser, logout, setUserContext } from "@/lib/auth"
import { supabase } from "@/lib/supabase"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"

export default function HomePage() {
  const [joinCode, setJoinCode] = useState("")
  const [user, setUser] = useState<any>(null)
  const [userRooms, setUserRooms] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [debugInfo, setDebugInfo] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)
  const [deleteRoomId, setDeleteRoomId] = useState<string | null>(null)
  const [deleteRoomCode, setDeleteRoomCode] = useState<string>("")
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [showDebugDetails, setShowDebugDetails] = useState(false)
  const [debugDetails, setDebugDetails] = useState<any[]>([])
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

  const runDiagnostic = async () => {
    if (!user) return

    try {
      console.log("🔍 Lancement du diagnostic RLS pour:", user.email)

      const { data: diagnosticData, error: diagnosticError } = await supabase.rpc("test_user_context_and_rooms", {
        test_email: user.email,
      })

      if (diagnosticError) {
        console.error("❌ Erreur diagnostic:", diagnosticError)
        setDebugDetails([
          { step: "Erreur", result: diagnosticError.message, details: "Impossible de lancer le diagnostic" },
        ])
      } else {
        console.log("📊 Résultats diagnostic:", diagnosticData)
        setDebugDetails(diagnosticData || [])
      }

      setShowDebugDetails(true)
    } catch (error) {
      console.error("💥 Erreur diagnostic:", error)
      setDebugDetails([{ step: "Erreur", result: error.message, details: "Erreur inattendue" }])
      setShowDebugDetails(true)
    }
  }

  const loadUserRooms = async () => {
    if (!user) return

    try {
      setDebugInfo(null)
      console.log("🔍 Chargement des rooms accessibles pour:", user.email)

      // Définir le contexte utilisateur
      await setUserContext(user.email)

      // Utiliser la nouvelle fonction pour récupérer toutes les rooms accessibles
      const { data: accessibleRooms, error: roomsError } = await supabase.rpc("get_accessible_rooms", {
        p_user_email: user.email, // Utiliser p_user_email au lieu de user_email pour correspondre au paramètre de la fonction
      })

      if (roomsError) {
        console.error("❌ Erreur chargement rooms:", roomsError)
        setDebugInfo(`Erreur: ${roomsError.message}`)

        // Fallback vers l'ancienne méthode
        const { data: fallbackData, error: fallbackError } = await supabase
          .from("rooms")
          .select("*")
          .eq("owner_email", user.email)
          .order("created_at", { ascending: false })

        if (!fallbackError && fallbackData) {
          const roomsWithAccess = fallbackData.map((room) => ({
            ...room,
            access_type: "owner",
            is_owner: true,
          }))
          setUserRooms(roomsWithAccess)
          setDebugInfo(`${roomsWithAccess.length} room(s) trouvée(s) (fallback)`)
        } else if (fallbackError) {
          setDebugInfo(`Erreur fallback: ${fallbackError.message}`)
        }
      } else {
        console.log("✅ Rooms accessibles récupérées:", accessibleRooms)
        setUserRooms(accessibleRooms || [])
        setDebugInfo(`${accessibleRooms?.length || 0} room(s) accessible(s)`)
      }
    } catch (error) {
      console.error("💥 Erreur inattendue:", error)
      setDebugInfo(`Erreur inattendue: ${error.message}`)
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
      await setUserContext(user.email)

      console.log("🏗️ Création room:", roomCode, "pour:", user.email)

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
        console.error("❌ Erreur insertion room:", insertError)
        throw insertError
      }

      console.log("✅ Room créée:", newRoom)

      // Recharger la liste des rooms
      setTimeout(() => {
        loadUserRooms()
        router.push(`/room/${roomCode}`)
      }, 500)
    } catch (error) {
      console.error("💥 Erreur création room:", error)
      setDebugInfo(`Erreur création: ${error.message}`)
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
      await setUserContext(user.email)

      console.log("🚪 Tentative de jointure room:", roomCodeUpper, "pour:", user.email)

      // Utiliser la nouvelle fonction join_room avec les noms de paramètres corrects
      const { data: joinResult, error: joinError } = await supabase.rpc("join_room", {
        p_room_code: roomCodeUpper, // Utiliser p_room_code au lieu de room_code
        p_user_email: user.email, // Utiliser p_user_email au lieu de user_email
      })

      if (joinError) {
        console.error("❌ Erreur jointure room:", joinError)
        alert(`Erreur lors de la jointure: ${joinError.message}`)
        return
      }

      if (!joinResult || joinResult.length === 0) {
        alert("Aucun résultat de la jointure")
        return
      }

      const result = joinResult[0]
      console.log("📋 Résultat jointure:", result)

      if (result.success) {
        console.log("✅ Jointure réussie:", result.message)
        setDebugInfo(`Succès: ${result.message}`)

        // Recharger la liste des rooms pour inclure la nouvelle room
        await loadUserRooms()

        // Rediriger vers la room
        router.push(`/room/${roomCodeUpper}`)
      } else {
        console.log("❌ Jointure échouée:", result.message)
        alert(result.message || "Impossible de rejoindre cette room")
      }
    } catch (error) {
      console.error("💥 Erreur joinRoom:", error)
      alert("Erreur lors de la connexion à la room")
    } finally {
      setIsLoading(false)
      setJoinCode("")
    }
  }

  const handleDeleteRoom = (roomId: string, roomCode: string) => {
    setDeleteRoomId(roomId)
    setDeleteRoomCode(roomCode)
    setDeleteDialogOpen(true)
  }

  const confirmDeleteRoom = async () => {
    if (!deleteRoomId || !user) return

    setIsLoading(true)
    try {
      await setUserContext(user.email)

      // Utiliser la fonction sécurisée pour supprimer la room
      const { data, error } = await supabase.rpc("delete_room", {
        p_room_id: deleteRoomId,
        p_user_email: user.email,
      })

      if (error) {
        console.error("❌ Erreur suppression room:", error)
        throw error
      }

      console.log("✅ Résultat suppression:", data)

      if (data && data.length > 0 && data[0].success) {
        // Mettre à jour la liste des rooms
        setUserRooms((prevRooms) => prevRooms.filter((room) => room.id !== deleteRoomId))
        setDebugInfo(`Room ${deleteRoomCode} supprimée avec succès`)
      } else {
        const message = data && data.length > 0 ? data[0].message : "Erreur inconnue"
        setDebugInfo(`Erreur: ${message}`)
      }
    } catch (error) {
      console.error("💥 Erreur suppression room:", error)
      setDebugInfo(`Erreur suppression: ${error.message}`)
      alert("Erreur lors de la suppression de la room")
    } finally {
      setDeleteDialogOpen(false)
      setDeleteRoomId(null)
      setDeleteRoomCode("")
      setIsLoading(false)
    }
  }

  const handleLogout = () => {
    logout()
    setUser(null)
    setUserRooms([])
    setDebugInfo(null)
  }

  const handleAuthSuccess = () => {
    setUser(getCurrentUser())
  }

  const getAccessIcon = (accessType: string, isOwner: boolean) => {
    if (isOwner) return <Crown className="h-3 w-3 text-yellow-500" />
    if (accessType === "editor") return <UserCheck className="h-3 w-3 text-green-500" />
    return <Users className="h-3 w-3 text-blue-500" />
  }

  const getAccessLabel = (accessType: string, isOwner: boolean) => {
    if (isOwner) return "Propriétaire"
    if (accessType === "editor") return "Éditeur"
    return "Lecteur"
  }

  if (!mounted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-pink-50 dark:from-gray-900 dark:to-gray-800 p-4">
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <Baby className="h-16 w-16 text-blue-500 dark:text-blue-400 mx-auto mb-4" />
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
        <div className="flex justify-between items-center mb-6">
          <div className="text-sm text-gray-600 dark:text-gray-300">
            Connecté: <span className="font-medium">{user.email}</span>
          </div>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={runDiagnostic}
              className="dark:text-gray-100"
              title="Diagnostic RLS"
            >
              <Bug className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={loadUserRooms}
              className="dark:text-gray-100"
              title="Recharger les rooms"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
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
          <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-200 text-sm rounded border border-blue-200 dark:border-blue-800">
            <strong>Debug:</strong> {debugInfo}
          </div>
        )}

        {showDebugDetails && (
          <Card className="mb-4 dark:bg-gray-800 dark:border-gray-700">
            <CardHeader>
              <CardTitle className="text-sm dark:text-gray-100">Diagnostic RLS</CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowDebugDetails(false)}
                className="absolute top-2 right-2"
              >
                ✕
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-xs">
                {debugDetails.map((detail, index) => (
                  <div key={index} className="flex justify-between">
                    <span className="font-medium">{detail.step}:</span>
                    <span className="text-gray-600 dark:text-gray-300">{detail.result}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="space-y-4">
          {userRooms.length > 0 && (
            <Card className="dark:bg-gray-800 dark:border-gray-700">
              <CardHeader>
                <CardTitle className="dark:text-gray-100">Mes Baby Rooms ({userRooms.length})</CardTitle>
                <CardDescription className="dark:text-gray-300">Cliquez pour accéder à vos rooms</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {userRooms.map((room) => (
                  <div key={room.id} className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      className="w-full justify-start dark:border-gray-600 dark:text-gray-100 dark:hover:bg-gray-700"
                      onClick={() => router.push(`/room/${room.code}`)}
                    >
                      <div className="flex items-center gap-2 flex-1">
                        {getAccessIcon(room.access_type, room.is_owner)}
                        <span className="font-mono">{room.code}</span>
                        <Badge variant="secondary" className="text-xs">
                          {getAccessLabel(room.access_type, room.is_owner)}
                        </Badge>
                      </div>
                      <span className="ml-auto text-xs text-gray-500">
                        {new Date(room.created_at).toLocaleDateString("fr-FR")}
                      </span>
                    </Button>
                    {room.is_owner && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="flex-shrink-0 text-red-500 hover:text-red-700 hover:bg-red-100 dark:hover:bg-red-900/20"
                        onClick={() => handleDeleteRoom(room.id, room.code)}
                        title="Supprimer cette room"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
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
                onKeyPress={(e) => e.key === "Enter" && joinRoom()}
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

        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-red-500" />
                Supprimer la room
              </AlertDialogTitle>
              <AlertDialogDescription>
                Êtes-vous sûr de vouloir supprimer la room <strong>{deleteRoomCode}</strong> ? Cette action est
                irréversible et supprimera tous les bébés et logs associés.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isLoading}>Annuler</AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => {
                  e.preventDefault()
                  confirmDeleteRoom()
                }}
                disabled={isLoading}
                className="bg-red-500 hover:bg-red-600"
              >
                {isLoading ? "Suppression..." : "Supprimer"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  )
}
