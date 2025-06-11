"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Copy, Check } from "lucide-react"
import BabyManager from "@/components/baby-manager"
import LogsTable from "@/components/logs-table"
import AddLogForm from "@/components/add-log-form"
import BabyInfoForm from "@/components/baby-info-form"
import { ThemeToggle } from "@/components/theme-toggle"
import EditLogForm from "@/components/edit-log-form"
import { getCurrentUser, setUserContext } from "@/lib/auth"
import { supabase } from "@/lib/supabase"

interface Baby {
  id: string
  name: string
  dateNaissance?: string
  semainesGestation?: number
  logs: BabyLog[]
}

interface BabyLog {
  id: string
  timestamp: string
  milkQuantity: number
  milkType: "maternel" | "formule"
  pipi: boolean
  caca: boolean
  remarque: string
  poids: number
}

interface Room {
  id: string
  code: string
  owner_email: string
  babies: { [key: string]: Baby }
}

// Composant HealthIndicator simplifié intégré
function SimpleHealthIndicator({ baby }: { baby: Baby }) {
  if (!baby || !baby.logs || baby.logs.length === 0) {
    return (
      <Card className="dark:bg-gray-800 dark:border-gray-700 bg-blue-50 dark:bg-blue-900/20">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <span className="h-4 w-4 text-blue-600 dark:text-blue-400">ℹ️</span>
            Indicateur de santé
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Badge variant="secondary">Pas assez de données</Badge>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Ajoutez des logs pour obtenir une analyse de santé
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }

  const recentLogs = baby.logs.slice(0, 5) // Derniers 5 logs
  const avgMilk =
    recentLogs.filter((l) => l.milkQuantity > 0).reduce((sum, log) => sum + log.milkQuantity, 0) /
    Math.max(recentLogs.filter((l) => l.milkQuantity > 0).length, 1)

  let status = "good"
  let title = "Développement normal"
  let description = "Les indicateurs semblent positifs"

  if (avgMilk < 80 && recentLogs.filter((l) => l.milkQuantity > 0).length > 0) {
    status = "warning"
    title = "À surveiller"
    description = "Quantité de lait possiblement faible"
  }

  return (
    <Card
      className={`dark:bg-gray-800 dark:border-gray-700 ${status === "good" ? "bg-green-50 dark:bg-green-900/20" : "bg-orange-50 dark:bg-orange-900/20"}`}
    >
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm">
          <span
            className={`h-4 w-4 ${status === "good" ? "text-green-600 dark:text-green-400" : "text-orange-600 dark:text-orange-400"}`}
          >
            {status === "good" ? "✓" : "⚠️"}
          </span>
          Indicateur de santé
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <Badge variant={status === "good" ? "default" : "destructive"}>{title}</Badge>
          <p className="text-sm text-gray-600 dark:text-gray-300">{description}</p>
        </div>
      </CardContent>
    </Card>
  )
}

export default function RoomPage() {
  const params = useParams()
  const router = useRouter()
  const roomCode = params.code as string

  const [user, setUser] = useState<any>(null)
  const [room, setRoom] = useState<Room | null>(null)
  const [selectedBabyId, setSelectedBabyId] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [editingLog, setEditingLog] = useState<BabyLog | null>(null)
  const [editingBaby, setEditingBaby] = useState<Baby | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    const u = getCurrentUser()
    setUser(u)
  }, [])

  useEffect(() => {
    if (!mounted) return
    if (!user) {
      router.push("/")
      return
    }
    loadRoom()
  }, [user, roomCode, mounted])

  const loadRoom = async () => {
    if (!user) return

    try {
      setError(null)
      console.log("Loading room:", roomCode, "for user:", user.email)

      // Définir le contexte utilisateur
      await setUserContext(user.email)

      // Charger la room
      const { data: roomData, error: roomError } = await supabase
        .from("rooms")
        .select("*")
        .eq("code", roomCode)
        .eq("owner_email", user.email)
        .single()

      if (roomError || !roomData) {
        setError("Room non trouvée ou accès non autorisé")
        return
      }

      // Charger les bébés
      const { data: babiesData } = await supabase.from("babies").select("*").eq("room_id", roomData.id)

      // Charger les logs
      const babyIds = babiesData?.map((b) => b.id) || []
      let logsData = []

      if (babyIds.length > 0) {
        const { data: fetchedLogs } = await supabase
          .from("logs")
          .select("*")
          .in("baby_id", babyIds)
          .order("timestamp", { ascending: false })

        logsData = fetchedLogs || []
      }

      // Organiser les données
      const babies: { [key: string]: Baby } = {}
      babiesData?.forEach((baby) => {
        babies[baby.id] = {
          id: baby.id,
          name: baby.name,
          dateNaissance: baby.date_naissance,
          semainesGestation: baby.semaines_gestation,
          logs: logsData
            .filter((log) => log.baby_id === baby.id)
            .map((log) => ({
              id: log.id,
              timestamp: log.timestamp,
              milkQuantity: log.milk_quantity || 0,
              milkType: log.milk_type || "maternel",
              pipi: log.pipi || false,
              caca: log.caca || false,
              remarque: log.remarque || "",
              poids: log.poids || 0,
            })),
        }
      })

      setRoom({
        id: roomData.id,
        code: roomData.code,
        owner_email: roomData.owner_email,
        babies,
      })

      // Sélectionner le premier bébé
      const babyIds2 = Object.keys(babies)
      if (babyIds2.length > 0) {
        setSelectedBabyId(babyIds2[0])
      }
    } catch (error) {
      console.error("Error loading room:", error)
      setError(`Erreur lors du chargement: ${error.message}`)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (!user) return
    loadRoom()
  }, [user, roomCode])

  const copyRoomCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error("Failed to copy:", err)
    }
  }

  const addBaby = async (name: string) => {
    if (!room || !user) return

    try {
      console.log("Adding baby:", name, "to room:", room.id, "for user:", user.email)

      // Utiliser uniquement la fonction SQL sécurisée
      const { data, error } = await supabase.rpc("create_baby_simple", {
        p_room_id: room.id,
        p_name: name,
        p_user_email: user.email,
      })

      if (error) {
        console.error("Function error:", error)
        throw new Error(`Erreur de fonction SQL: ${error.message}`)
      }

      if (!data || data.length === 0) {
        throw new Error("Aucune donnée retournée par la fonction")
      }

      const result = data[0]
      if (!result.success || !result.baby_id) {
        throw new Error("Échec de la création du bébé - vérifiez vos permissions")
      }

      console.log("Baby created successfully with function:", result)

      // Créer le bébé directement avec les données retournées par la fonction
      const baby: Baby = {
        id: result.baby_id,
        name: result.baby_name || name,
        dateNaissance: undefined,
        semainesGestation: undefined,
        logs: [],
      }

      // Mettre à jour l'état immédiatement
      setRoom({
        ...room,
        babies: { ...room.babies, [baby.id]: baby },
      })
      setSelectedBabyId(baby.id)
      console.log("Baby added successfully:", baby)

      // Optionnel : essayer de récupérer les données complètes en arrière-plan
      setTimeout(async () => {
        try {
          const { data: babyDataArray } = await supabase.from("babies").select("*").eq("id", result.baby_id)

          if (babyDataArray && babyDataArray.length > 0) {
            const babyData = babyDataArray[0]
            const updatedBaby: Baby = {
              id: babyData.id,
              name: babyData.name,
              dateNaissance: babyData.date_naissance,
              semainesGestation: babyData.semaines_gestation,
              logs: baby.logs, // Garder les logs existants
            }

            setRoom((currentRoom) => {
              if (!currentRoom) return currentRoom
              return {
                ...currentRoom,
                babies: { ...currentRoom.babies, [updatedBaby.id]: updatedBaby },
              }
            })
            console.log("Baby data updated with complete info:", updatedBaby)
          }
        } catch (error) {
          console.log("Background fetch failed, but baby is already created:", error)
        }
      }, 1000)
    } catch (error) {
      console.error("Error adding baby:", error)
      alert(`Erreur lors de l'ajout du bébé: ${error.message}`)
    }
  }

  const addLog = async (log: Omit<BabyLog, "id">) => {
    if (!room || !selectedBabyId || !user) return

    try {
      console.log("Adding log for baby:", selectedBabyId, "by user:", user.email)

      // Utiliser uniquement la fonction SQL sécurisée
      const { data, error } = await supabase.rpc("create_log_simple", {
        p_baby_id: selectedBabyId,
        p_timestamp: log.timestamp,
        p_milk_quantity: log.milkQuantity,
        p_milk_type: log.milkType,
        p_pipi: log.pipi,
        p_caca: log.caca,
        p_remarque: log.remarque,
        p_poids: log.poids,
        p_user_email: user.email,
      })

      if (error) {
        console.error("Function error:", error)
        throw new Error(`Erreur de fonction SQL: ${error.message}`)
      }

      if (!data || data.length === 0) {
        throw new Error("Aucune donnée retournée par la fonction")
      }

      const result = data[0]
      if (!result.success || !result.log_id) {
        throw new Error("Échec de la création du log - vérifiez vos permissions")
      }

      console.log("Log created successfully with function:", result)

      // Créer le log directement avec les données fournies
      const newLog: BabyLog = {
        id: result.log_id,
        timestamp: log.timestamp,
        milkQuantity: log.milkQuantity,
        milkType: log.milkType,
        pipi: log.pipi,
        caca: log.caca,
        remarque: log.remarque,
        poids: log.poids,
      }

      // Mettre à jour l'état immédiatement
      const updatedBaby = {
        ...room.babies[selectedBabyId],
        logs: [newLog, ...room.babies[selectedBabyId].logs],
      }

      setRoom({
        ...room,
        babies: { ...room.babies, [selectedBabyId]: updatedBaby },
      })
      console.log("Log added successfully")

      // Optionnel : essayer de récupérer les données complètes en arrière-plan
      setTimeout(async () => {
        try {
          const { data: logDataArray } = await supabase.from("logs").select("*").eq("id", result.log_id)

          if (logDataArray && logDataArray.length > 0) {
            const logData = logDataArray[0]
            const updatedLogFromDB: BabyLog = {
              id: logData.id,
              timestamp: logData.timestamp,
              milkQuantity: logData.milk_quantity,
              milkType: logData.milk_type,
              pipi: logData.pipi,
              caca: logData.caca,
              remarque: logData.remarque,
              poids: logData.poids,
            }

            setRoom((currentRoom) => {
              if (!currentRoom || !selectedBabyId) return currentRoom
              const currentBaby = currentRoom.babies[selectedBabyId]
              if (!currentBaby) return currentRoom

              return {
                ...currentRoom,
                babies: {
                  ...currentRoom.babies,
                  [selectedBabyId]: {
                    ...currentBaby,
                    logs: currentBaby.logs.map((l) => (l.id === result.log_id ? updatedLogFromDB : l)),
                  },
                },
              }
            })
            console.log("Log data updated with complete info:", updatedLogFromDB)
          }
        } catch (error) {
          console.log("Background fetch failed, but log is already created:", error)
        }
      }, 1000)
    } catch (error) {
      console.error("Error adding log:", error)
      alert(`Erreur lors de l'ajout du log: ${error.message}`)
    }
  }

  const updateLog = async (updatedLog: BabyLog) => {
    if (!room || !selectedBabyId || !user) return

    try {
      const { data, error } = await supabase.rpc("update_log_simple", {
        p_log_id: updatedLog.id,
        p_timestamp: updatedLog.timestamp,
        p_milk_quantity: updatedLog.milkQuantity,
        p_milk_type: updatedLog.milkType,
        p_pipi: updatedLog.pipi,
        p_caca: updatedLog.caca,
        p_remarque: updatedLog.remarque,
        p_poids: updatedLog.poids,
        p_user_email: user.email,
      })

      if (error || !data) {
        throw new Error("Erreur lors de la mise à jour du log")
      }

      const updatedBaby = {
        ...room.babies[selectedBabyId],
        logs: room.babies[selectedBabyId].logs.map((log) => (log.id === updatedLog.id ? updatedLog : log)),
      }

      setRoom({
        ...room,
        babies: { ...room.babies, [selectedBabyId]: updatedBaby },
      })
      setEditingLog(null)
    } catch (error) {
      console.error("Error updating log:", error)
      alert("Erreur lors de la modification du log")
    }
  }

  const updateBaby = async (updatedBaby: Baby) => {
    if (!room || !user) return

    try {
      const { data, error } = await supabase.rpc("update_baby_simple", {
        p_baby_id: updatedBaby.id,
        p_name: updatedBaby.name,
        p_date_naissance: updatedBaby.dateNaissance || null,
        p_semaines_gestation: updatedBaby.semainesGestation || null,
        p_user_email: user.email,
      })

      if (error || !data) {
        throw new Error("Erreur lors de la mise à jour du bébé")
      }

      setRoom({
        ...room,
        babies: { ...room.babies, [updatedBaby.id]: updatedBaby },
      })
      setEditingBaby(null)
    } catch (error) {
      console.error("Error updating baby:", error)
      alert("Erreur lors de la modification du bébé")
    }
  }

  const deleteBaby = async (babyId: string) => {
    if (!room || !user) return

    try {
      const { data, error } = await supabase.rpc("delete_baby_simple", {
        p_baby_id: babyId,
        p_user_email: user.email,
      })

      if (error || !data) {
        throw new Error("Erreur lors de la suppression du bébé")
      }

      const { [babyId]: deletedBaby, ...remainingBabies } = room.babies
      setRoom({ ...room, babies: remainingBabies })
      setEditingBaby(null)

      if (selectedBabyId === babyId) {
        const remainingIds = Object.keys(remainingBabies)
        setSelectedBabyId(remainingIds.length > 0 ? remainingIds[0] : null)
      }
    } catch (error) {
      console.error("Error deleting baby:", error)
      alert("Erreur lors de la suppression du bébé")
    }
  }

  if (!mounted) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 flex items-center justify-center">
        <div className="dark:text-gray-100">Chargement...</div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 flex items-center justify-center">
        <div className="dark:text-gray-100">Chargement...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 flex items-center justify-center">
        <div className="text-center">
          <div className="dark:text-gray-100 mb-4">{error}</div>
          <Button onClick={() => router.push("/")} variant="outline">
            Retour à l'accueil
          </Button>
        </div>
      </div>
    )
  }

  if (!room) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 flex items-center justify-center">
        <div className="dark:text-gray-100">Room non trouvée</div>
      </div>
    )
  }

  const babies = Object.values(room.babies)
  const selectedBaby = selectedBabyId ? room.babies[selectedBabyId] : null

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <Button
            variant="ghost"
            onClick={() => router.push("/")}
            className="flex items-center gap-2 dark:text-gray-100 dark:hover:bg-gray-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour
          </Button>

          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="font-mono text-sm px-3 py-1 dark:bg-gray-700 dark:text-gray-100">
              {roomCode}
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={copyRoomCode}
              className="flex items-center gap-1 dark:border-gray-600 dark:text-gray-100 dark:hover:bg-gray-800"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "Copié!" : "Copier"}
            </Button>
            <ThemeToggle />
          </div>
        </div>

        {/* Baby Management */}
        <Card className="mb-6 dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <CardTitle className="dark:text-gray-100">Gestion des bébés</CardTitle>
          </CardHeader>
          <CardContent>
            <BabyManager
              babies={babies}
              selectedBabyId={selectedBabyId}
              onSelectBaby={setSelectedBabyId}
              onAddBaby={addBaby}
              onEditBaby={setEditingBaby}
            />
          </CardContent>
        </Card>

        {/* Logs Section */}
        {selectedBaby ? (
          <div className="space-y-6">
            {editingBaby ? (
              <BabyInfoForm
                baby={editingBaby}
                onUpdateBaby={updateBaby}
                onDeleteBaby={deleteBaby}
                onCancel={() => setEditingBaby(null)}
              />
            ) : editingLog ? (
              <EditLogForm log={editingLog} onUpdateLog={updateLog} onCancel={() => setEditingLog(null)} />
            ) : (
              <>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2">
                    <Card className="dark:bg-gray-800 dark:border-gray-700">
                      <CardHeader>
                        <CardTitle className="dark:text-gray-100">Ajouter un log pour {selectedBaby.name}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <AddLogForm onAddLog={addLog} />
                      </CardContent>
                    </Card>
                  </div>
                  <div>
                    <SimpleHealthIndicator baby={selectedBaby} />
                  </div>
                </div>

                <Card className="dark:bg-gray-800 dark:border-gray-700">
                  <CardHeader>
                    <CardTitle className="dark:text-gray-100">Historique des logs - {selectedBaby.name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <LogsTable logs={selectedBaby.logs} onEditLog={setEditingLog} />
                  </CardContent>
                </Card>
              </>
            )}
          </div>
        ) : babies.length === 0 ? (
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="text-center py-12">
              <p className="text-gray-500 dark:text-gray-400 mb-4">Aucun bébé ajouté pour le moment</p>
              <p className="text-sm text-gray-400 dark:text-gray-500">
                Ajoutez un bébé pour commencer à enregistrer ses activités
              </p>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </div>
  )
}
