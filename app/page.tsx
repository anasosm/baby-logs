"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { DropdownMenu,DropdownMenuTrigger,DropdownMenuContent,DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Baby, Users, LogOut, RefreshCw, Trash2, AlertCircle, Bug, Crown, UserCheck, Edit2, MoreVertical } from "lucide-react"
import { ThemeToggle } from "@/components/theme-toggle"
import { LanguageToggle } from "@/components/language-toggle"
import AuthFormEmail from "@/components/auth-form-email"
import RoomNameDialog from "@/components/room-name-dialog"
import { getCurrentUser, logout, setUserContext } from "@/lib/auth-email"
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
import { useTranslations } from "@/lib/i18n"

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
  const [roomNameDialogOpen, setRoomNameDialogOpen] = useState(false)
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null)
  const [editingRoomName, setEditingRoomName] = useState<string>("")
  const router = useRouter()
  const { t, mounted: i18nMounted } = useTranslations()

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
        p_user_email: user.email,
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
            name: room.name || `Room ${room.code}`,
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

  const createRoom = async (roomName?: string) => {
    if (!user) return

    setIsLoading(true)
    setDebugInfo(null)

    try {
      const roomCode = generateRoomCode()
      await setUserContext(user.email)

      console.log("🏗️ Création room avec nom:", roomName, "code:", roomCode, "pour:", user.email)

      // Essayer d'abord la fonction sécurisée
      try {
        const { data: createResult, error: createError } = await supabase.rpc("create_room_secure", {
          p_room_code: roomCode,
          p_owner_email: user.email,
          p_room_name: roomName || null,
        })

        if (!createError && createResult && createResult.length > 0) {
          const result = createResult[0]
          if (result.success) {
            console.log("✅ Room créée avec fonction sécurisée:", result)
            setDebugInfo(`Room "${result.room_name}" créée avec succès`)

            // Recharger la liste des rooms et rediriger
            setTimeout(() => {
              loadUserRooms()
              router.push(`/room/${result.room_code}`)
            }, 500)
            return
          } else {
            console.log("⚠️ Fonction sécurisée a échoué:", result.message)
          }
        } else if (createError) {
          console.log("⚠️ Erreur fonction sécurisée:", createError.message)
        }
      } catch (secureError) {
        console.log("⚠️ Exception fonction sécurisée:", secureError.message)
      }

      // Fallback vers la fonction simple
      console.log("🔄 Tentative avec fonction simple...")
      try {
        const { data: simpleResult, error: simpleError } = await supabase.rpc("create_room_simple", {
          p_room_code: roomCode,
          p_owner_email: user.email,
          p_room_name: roomName || null,
        })

        if (!simpleError && simpleResult && simpleResult.length > 0) {
          const result = simpleResult[0]
          if (result.success) {
            console.log("✅ Room créée avec fonction simple:", result)
            setDebugInfo(`Room "${result.room_name}" créée avec succès (fonction simple)`)

            // Recharger la liste des rooms et rediriger
            setTimeout(() => {
              loadUserRooms()
              router.push(`/room/${roomCode}`)
            }, 500)
            return
          } else {
            console.log("⚠️ Fonction simple a échoué:", result.message)
          }
        } else if (simpleError) {
          console.log("⚠️ Erreur fonction simple:", simpleError.message)
        }
      } catch (simpleError) {
        console.log("⚠️ Exception fonction simple:", simpleError.message)
      }

      // Fallback final
      console.log("🔄 Tentative avec fonction fallback...")
      try {
        const { data: fallbackResult, error: fallbackError } = await supabase.rpc("create_room_fallback", {
          p_room_code: roomCode,
          p_owner_email: user.email,
          p_room_name: roomName || null,
        })

        if (!fallbackError && fallbackResult && fallbackResult.length > 0) {
          const result = fallbackResult[0]
          if (result.success) {
            console.log("✅ Room créée avec fonction fallback:", result)
            setDebugInfo(`Room "${result.room_name}" créée avec succès (fallback)`)

            // Recharger la liste des rooms et rediriger
            setTimeout(() => {
              loadUserRooms()
              router.push(`/room/${roomCode}`)
            }, 500)
            return
          } else {
            console.log("❌ Fonction fallback a échoué:", result.message)
            throw new Error(result.message)
          }
        } else if (fallbackError) {
          console.log("❌ Erreur fonction fallback:", fallbackError.message)
          throw new Error(fallbackError.message)
        }
      } catch (fallbackError) {
        console.log("❌ Exception fonction fallback:", fallbackError.message)
        throw new Error(fallbackError.message)
      }

      // Si toutes les méthodes ont échoué
      throw new Error("Toutes les méthodes de création ont échoué")
    } catch (error) {
      console.error("💥 Erreur création room:", error)
      setDebugInfo(`Erreur création: ${error.message}`)
      alert(`${t("error-creating-room")}: ${error.message}`)
    } finally {
      setIsLoading(false)
    }
  }

  const handleCreateRoom = () => {
    setRoomNameDialogOpen(true)
  }

  const handleEditRoomName = (roomId: string, currentName: string) => {
    setEditingRoomId(roomId)
    setEditingRoomName(currentName)
    setRoomNameDialogOpen(true)
  }

  const handleRoomNameConfirm = async (roomName: string) => {
    if (editingRoomId) {
      // Modifier le nom d'une room existante
      try {
        setIsLoading(true)
        await setUserContext(user.email)

        const { data, error } = await supabase.rpc("update_room_name", {
          p_room_id: editingRoomId,
          p_new_name: roomName,
          p_user_email: user.email,
        })

        if (error) {
          console.error("❌ Erreur modification nom room:", error)
          alert("Erreur lors de la modification du nom")
          return
        }

        if (data && data.length > 0 && data[0].success) {
          console.log("✅ Nom de room modifié:", data[0].message)
          setDebugInfo(`Nom de room modifié: "${roomName}"`)

          // Mettre à jour la liste des rooms
          setUserRooms((prevRooms) =>
            prevRooms.map((room) => (room.id === editingRoomId ? { ...room, name: roomName } : room)),
          )
        } else {
          const message = data && data.length > 0 ? data[0].message : "Erreur inconnue"
          alert(message)
        }
      } catch (error) {
        console.error("💥 Erreur modification nom:", error)
        alert("Erreur lors de la modification du nom")
      } finally {
        setIsLoading(false)
        setEditingRoomId(null)
        setEditingRoomName("")
      }
    } else {
      // Créer une nouvelle room
      await createRoom(roomName)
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
        p_room_code: roomCodeUpper,
        p_user_email: user.email,
      })

      if (joinError) {
        console.error("❌ Erreur jointure room:", joinError)
        alert(`${t("error-joining-room")}: ${joinError.message}`)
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
      alert(t("error-joining-room"))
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
    if (isOwner) return t("owner")
    if (accessType === "editor") return t("editor")
    return t("viewer")
  }

  if (!mounted || !i18nMounted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-pink-50 dark:from-gray-900 dark:to-gray-800 p-4">
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <Baby className="h-16 w-16 text-blue-500 dark:text-blue-400 mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-300">{t("loading")}</p>
          </div>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-pink-50 dark:from-gray-900 dark:to-gray-800 p-4">
        <div className="max-w-md mx-auto pt-20">
          <div className="flex justify-end mb-6 gap-2">
            <LanguageToggle />
            <ThemeToggle />
          </div>
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <Baby className="h-16 w-16 text-blue-500 dark:text-blue-400" />
            </div>
            <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100 mb-2">Baby Activity Lite</h1>
            <p className="text-gray-600 dark:text-gray-300">{t("track-baby-activities")}</p>
          </div>
          <AuthFormEmail onSuccess={handleAuthSuccess} />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-pink-50 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="max-w-md mx-auto pt-20">
        <div className="flex justify-between items-center mb-6">
          <div className="text-sm text-gray-600 dark:text-gray-300">
            <span className="font-medium">{user.email}</span>
          </div>
          <div className="flex gap-2">
            {/*
                <Button
                variant="ghost"
                size="sm"
                onClick={runDiagnostic}
                className="dark:text-gray-100"
                title={t("diagnostic-rls")}
                >
                <Bug className="h-4 w-4" />
                </Button>
            
                <Button
                variant="ghost"
                size="sm"
                onClick={loadUserRooms}
                className="dark:text-gray-100"
                title={t("reload-rooms")}
                >
                <RefreshCw className="h-4 w-4" />
                </Button>
            */}
            <Button
                variant="ghost"
                size="sm"
                onClick={loadUserRooms}
                className="dark:text-gray-100"
                title={t("reload-rooms")}
                >
                <RefreshCw className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={handleLogout} className="dark:text-gray-100">
              <LogOut className="h-4 w-4" />
            </Button>
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </div>

        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <Baby className="h-16 w-16 text-blue-500 dark:text-blue-400" />
          </div>
          <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100 mb-2">Baby Activity Lite</h1>
          <p className="text-gray-600 dark:text-gray-300">{t("track-baby-activities")}</p>
        </div>

        {/*debugInfo && (
          <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-200 text-sm rounded border border-blue-200 dark:border-blue-800">
            <strong>{t("debug")}:</strong> {debugInfo}
          </div>
        )*/}

        {/*showDebugDetails && (
          <Card className="mb-4 dark:bg-gray-800 dark:border-gray-700">
            <CardHeader>
              <CardTitle className="text-sm dark:text-gray-100">{t("diagnostic-rls")}</CardTitle>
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
        )*/}

        <div className="space-y-4">
          {userRooms.length > 0 && (
            <Card className="dark:bg-gray-800 dark:border-gray-700">
              <CardHeader>
                <CardTitle className="dark:text-gray-100">
                  {t("my-baby-rooms")} ({userRooms.length})
                </CardTitle>
                <CardDescription className="dark:text-gray-300">{t("click-to-access")}</CardDescription>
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
                        <div className="flex flex-col items-start">
                          <span className="font-medium">{room.name}</span>
                          <span className="text-xs text-gray-500 font-mono">{room.code}</span>
                        </div>
                        <Badge variant="secondary" className="text-xs ml-auto">
                          {getAccessLabel(room.access_type, room.is_owner)}
                        </Badge>
                      </div>
                    </Button>
                    {room.is_owner && (
                        <div className="flex-shrink-0">
                            <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                variant="ghost"
                                size="icon"
                                className="text-gray-500 hover:text-gray-700 dark:hover:text-white"
                                >
                                <MoreVertical className="h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-40">
                                <DropdownMenuItem onClick={() => handleEditRoomName(room.id, room.name)}>
                                 <Edit2 className="h-4 w-4" /> Modifier
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                onClick={() => handleDeleteRoom(room.id, room.code)}
                                className="text-red-600 dark:text-red-400"
                                >
                                <Trash2 className="h-4 w-4" /> Supprimer
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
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
                {t("create-baby-room")}
              </CardTitle>
              <CardDescription className="dark:text-gray-300">{t("create-room-description")}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={handleCreateRoom} className="w-full" size="lg" disabled={isLoading}>
                {isLoading ? t("creating") : t("create-room")}
              </Button>
            </CardContent>
          </Card>

          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 dark:text-gray-100">
                <Users className="h-5 w-5" />
                {t("join-baby-room")}
              </CardTitle>
              <CardDescription className="dark:text-gray-300">{t("join-room-description")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input
                placeholder={t("room-code-placeholder")}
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
                {isLoading ? t("joining") : t("join")}
              </Button>
            </CardContent>
          </Card>
        </div>

        <RoomNameDialog
          open={roomNameDialogOpen}
          onOpenChange={setRoomNameDialogOpen}
          onConfirm={handleRoomNameConfirm}
          defaultName={editingRoomName}
          title={editingRoomId ? t("modify-room-name") : t("room-name")}
          description={editingRoomId ? t("modify-room-name-description") : t("room-name-description")}
        />

        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-red-500" />
                {t("delete-room")}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {t("delete-room-confirm")} <strong>{deleteRoomCode}</strong>
                {t("delete-room-warning")}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isLoading}>{t("cancel")}</AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => {
                  e.preventDefault()
                  confirmDeleteRoom()
                }}
                disabled={isLoading}
                className="bg-red-500 hover:bg-red-600"
              >
                {isLoading ? t("deleting") : t("delete")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  )
}
