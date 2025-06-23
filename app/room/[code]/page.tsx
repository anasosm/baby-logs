"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Copy, Check, Bug, Crown, UserCheck, Users, Edit2, Plus } from "lucide-react"
import BabyManager from "@/components/baby-manager"
import LogsTable from "@/components/logs-table"
import AddLogForm from "@/components/add-log-form"
import BabyInfoForm from "@/components/baby-info-form"
import RoomNameDialog from "@/components/room-name-dialog"
import { ThemeToggle } from "@/components/theme-toggle"
import EditLogForm from "@/components/edit-log-form"
import { getCurrentUser, setUserContext } from "@/lib/auth-email"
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
  name: string
  owner_email: string
  access_type: string
  is_owner: boolean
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
  const [debugInfo, setDebugInfo] = useState<string | null>(null)
  const [showDebugDetails, setShowDebugDetails] = useState(false)
  const [debugDetails, setDebugDetails] = useState<any[]>([])
  const [roomNameDialogOpen, setRoomNameDialogOpen] = useState(false)
  const [showAddLogForm, setShowAddLogForm] = useState(false);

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

  const runRoomDiagnostic = async () => {
    if (!user || !roomCode) return

    try {
      console.log("🔍 Diagnostic room pour:", roomCode, "user:", user.email)

      const { data: diagnosticData, error: diagnosticError } = await supabase.rpc("diagnose_babies_and_logs", {
        test_email: user.email,
        test_room_code: roomCode,
      })

      if (diagnosticError) {
        console.error("❌ Erreur diagnostic room:", diagnosticError)
        setDebugDetails([
          { step: "Erreur", result: diagnosticError.message, details: "Impossible de lancer le diagnostic" },
        ])
      } else {
        console.log("📊 Résultats diagnostic room:", diagnosticData)
        setDebugDetails(diagnosticData || [])
      }

      setShowDebugDetails(true)
    } catch (error) {
      console.error("💥 Erreur diagnostic room:", error)
      setDebugDetails([{ step: "Erreur", result: error.message, details: "Erreur inattendue" }])
      setShowDebugDetails(true)
    }
  }

  const loadRoom = async () => {
    if (!user) return

    try {
      setError(null)
      console.log("🔍 Chargement room:", roomCode, "pour user:", user.email)

      // Définir le contexte utilisateur
      await setUserContext(user.email)

      // Vérifier l'accès à la room avec les nouveaux noms de paramètres
      const { data: accessData, error: accessError } = await supabase.rpc("check_room_access", {
        p_room_code: roomCode,
        p_user_email: user.email,
      })

      if (accessError) {
        console.error("❌ Erreur vérification accès:", accessError)
        setError("Erreur lors de la vérification d'accès")
        return
      }

      if (!accessData || accessData.length === 0) {
        setError("Room non trouvée")
        return
      }

      const access = accessData[0]
      console.log("🔐 Accès vérifié:", access)

      if (!access.has_access) {
        setError("Accès non autorisé à cette room")
        return
      }

      // Charger les données complètes de la room
      try {
        const { data: completeData, error: completeError } = await supabase.rpc("get_room_complete_data", {
          p_room_code: roomCode,
          p_user_email: user.email,
        })

        if (!completeError && completeData && completeData.length > 0) {
          console.log("✅ Données complètes récupérées:", completeData)

          // Organiser les données
          const roomData = completeData[0]
          const babies: { [key: string]: Baby } = {}

          completeData.forEach((row) => {
            if (row.baby_id) {
              if (!babies[row.baby_id]) {
                babies[row.baby_id] = {
                  id: row.baby_id,
                  name: row.baby_name,
                  dateNaissance: row.baby_date_naissance,
                  semainesGestation: row.baby_semaines_gestation,
                  logs: [],
                }
              }

              if (row.log_id) {
                babies[row.baby_id].logs.push({
                  id: row.log_id,
                  timestamp: row.log_timestamp,
                  milkQuantity: row.log_milk_quantity || 0,
                  milkType: row.log_milk_type || "maternel",
                  pipi: row.log_pipi || false,
                  caca: row.log_caca || false,
                  remarque: row.log_remarque || "",
                  poids: row.log_poids || 0,
                })
              }
            }
          })

          setRoom({
            id: roomData.room_id,
            code: roomData.room_code_out,
            name: roomData.room_name, // Utiliser directement le nom retourné par la fonction
            owner_email: roomData.room_owner_email,
            access_type: access.access_type,
            is_owner: access.access_type === "owner",
            babies,
          })

          // Sélectionner le premier bébé
          const babyIds = Object.keys(babies)
          if (babyIds.length > 0) {
            setSelectedBabyId(babyIds[0])
          }

          setDebugInfo(
            `Room "${roomData.room_name}" chargée avec ${Object.keys(babies).length} bébé(s) - Accès: ${access.access_type}`,
          )
          setIsLoading(false)
          return
        } else {
          console.log("⚠️ Fonction complète échouée:", completeError)
        }
      } catch (completeErr) {
        console.log("⚠️ Fonction complète non disponible:", completeErr)
      }

      // Fallback: chargement basique avec le nom de la room
      setRoom({
        id: access.room_id,
        code: roomCode,
        name: access.room_name || `Room ${roomCode}`, // Utiliser le nom retourné par check_room_access
        owner_email: access.owner_email,
        access_type: access.access_type,
        is_owner: access.access_type === "owner",
        babies: {},
      })

      setDebugInfo(`Room "${access.room_name || roomCode}" chargée (basique) - Accès: ${access.access_type}`)
    } catch (error) {
      console.error("💥 Erreur chargement room:", error)
      setError(`Erreur lors du chargement: ${error.message}`)
    } finally {
      setIsLoading(false)
    }
  }

  const updateRoomName = async (newName: string) => {
    if (!room || !user || !room.is_owner) return

    try {
      await setUserContext(user.email)

      const { data, error } = await supabase.rpc("update_room_name", {
        p_room_id: room.id,
        p_new_name: newName,
        p_user_email: user.email,
      })

      if (error) {
        console.error("❌ Erreur modification nom room:", error)
        alert("Erreur lors de la modification du nom")
        return
      }

      if (data && data.length > 0 && data[0].success) {
        console.log("✅ Nom de room modifié:", data[0].message)
        setRoom({ ...room, name: newName })
        setDebugInfo(`Nom de room modifié: "${newName}"`)
      } else {
        const message = data && data.length > 0 ? data[0].message : "Erreur inconnue"
        alert(message)
      }
    } catch (error) {
      console.error("💥 Erreur modification nom:", error)
      alert("Erreur lors de la modification du nom")
    }
  }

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

    // Vérifier les permissions
    if (!room.is_owner && room.access_type !== "editor") {
      alert("Vous n'avez pas les permissions pour ajouter un bébé")
      return
    }

    try {
      console.log("Adding baby:", name, "to room:", room.id, "for user:", user.email)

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

      const baby: Baby = {
        id: result.baby_id,
        name: result.baby_name || name,
        dateNaissance: undefined,
        semainesGestation: undefined,
        logs: [],
      }

      setRoom({
        ...room,
        babies: { ...room.babies, [baby.id]: baby },
      })
      setSelectedBabyId(baby.id)
      console.log("Baby added successfully:", baby)
    } catch (error) {
      console.error("Error adding baby:", error)
      alert(`Erreur lors de l'ajout du bébé: ${error.message}`)
    }
  }

  const addLog = async (log: Omit<BabyLog, "id">) => {
    if (!room || !selectedBabyId || !user) return


    // Vérifier les permissions
    if (!room.is_owner && room.access_type !== "editor") {
      alert("Vous n'avez pas les permissions pour ajouter un log")
      return
    }

    try {
      console.log("Adding log for baby:", selectedBabyId, "by user:", user.email)
        console.log("log.timestamp",log.timestamp)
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
        console.log('newLog --->', newLog);

      const updatedBaby = {
        ...room.babies[selectedBabyId],
        logs: [newLog, ...room.babies[selectedBabyId].logs],
      }

      setRoom({
        ...room,
        babies: { ...room.babies, [selectedBabyId]: updatedBaby },
      })
      setShowAddLogForm(false)
      console.log("Log added successfully")
    } catch (error) {
      console.error("Error adding log:", error)
      alert(`Erreur lors de l'ajout du log: ${error.message}`)
    }
  }

  const updateLog = async (updatedLog: BabyLog) => {
    if (!room || !selectedBabyId || !user) return

    // Vérifier les permissions
    if (!room.is_owner && room.access_type !== "editor") {
      alert("Vous n'avez pas les permissions pour modifier un log")
      return
    }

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

  const deleteLog = async (logId: string) => {
    if (!room || !selectedBabyId || !user) return

    // Vérifier les permissions
    if (!room.is_owner && room.access_type !== "editor") {
      alert("Vous n'avez pas les permissions pour supprimer un log")
      return
    }

    try {
      const { data, error } = await supabase.rpc("delete_log_simple", {
        p_log_id: logId,
        p_user_email: user.email,
      })

      if (error || !data) {
        throw new Error("Erreur lors de la suppression du log")
      }

      const updatedBaby = {
        ...room.babies[selectedBabyId],
        logs: room.babies[selectedBabyId].logs.filter((log) => log.id !== logId),
      }

      setRoom({
        ...room,
        babies: { ...room.babies, [selectedBabyId]: updatedBaby },
      })
      setEditingLog(null)
    } catch (error) {
      console.error("Error deleting log:", error)
      alert("Erreur lors de la suppression du log")
    }
  }

  const updateBaby = async (updatedBaby: Baby) => {
    if (!room || !user) return

    // Vérifier les permissions
    if (!room.is_owner && room.access_type !== "editor") {
      alert("Vous n'avez pas les permissions pour modifier un bébé")
      return
    }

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

    // Vérifier les permissions
    if (!room.is_owner && room.access_type !== "editor") {
      alert("Vous n'avez pas les permissions pour supprimer un bébé")
      return
    }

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

  const getAccessIcon = (accessType: string, isOwner: boolean) => {
    if (isOwner) return <Crown className="h-4 w-4 text-yellow-500" />
    if (accessType === "editor") return <UserCheck className="h-4 w-4 text-green-500" />
    return <Users className="h-4 w-4 text-blue-500" />
  }

  const getAccessLabel = (accessType: string, isOwner: boolean) => {
    if (isOwner) return "Propriétaire"
    if (accessType === "editor") return "Éditeur"
    return "Lecteur"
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
  const canEdit = room.is_owner || room.access_type === "editor"

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <Button
            variant="outline"
            onClick={() => router.push("/")}
            className="flex items-center gap-2 dark:text-gray-100 dark:hover:bg-gray-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour
          </Button>

          <div className="flex items-center gap-2">
            
            <Badge variant="secondary" className="font-mono text-xs px-2 py-0 dark:bg-gray-700 dark:text-gray-100">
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
            {/*
            <Button
              variant="ghost"
              size="sm"
              onClick={runRoomDiagnostic}
              className="dark:text-gray-100"
              title="Diagnostic room"
            >
              <Bug className="h-4 w-4" />
            </Button>
            */}
            <ThemeToggle />
          </div>
        </div>

       <div className="flex items-center gap-2 text-2xl font-bold text-gray-800 dark:text-white mb-6">
          {getAccessIcon(room.access_type, room.is_owner)}
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-2">
              <span>{room.name}</span>
              {room.is_owner && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setRoomNameDialogOpen(true)}
                  className="h-6 w-6 p-0 text-blue-500 hover:text-blue-700"
                  title="Modifier le nom"
                >
                  <Edit2 className="h-3 w-3" />
                </Button>
              )}
            </div>
          </div>
        </div>

        {/*debugInfo && (
          <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-200 text-sm rounded border border-blue-200 dark:border-blue-800">
            <strong>Debug:</strong> {debugInfo}
          </div>
        )*/}

        {/*showDebugDetails && (
          <Card className="mb-4 dark:bg-gray-800 dark:border-gray-700">
            <CardHeader>
              <CardTitle className="text-sm dark:text-gray-100">Diagnostic Room</CardTitle>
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

        {/* Baby Management */}
        <Card className="mb-6 dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <CardTitle className="dark:text-gray-100">Mes bébés</CardTitle>
          </CardHeader>
          <CardContent>
            <BabyManager
              babies={babies}
              selectedBabyId={selectedBabyId}
              onSelectBaby={setSelectedBabyId}
              onAddBaby={canEdit ? addBaby : undefined}
              onEditBaby={canEdit ? setEditingBaby : undefined}
            />
          </CardContent>
        </Card>

        {/* Logs Section */}
        {selectedBaby ? (
          <div className="space-y-6">
            {editingBaby && canEdit ? (
              <BabyInfoForm
                baby={editingBaby}
                onUpdateBaby={updateBaby}
                onDeleteBaby={deleteBaby}
                onCancel={() => setEditingBaby(null)}
              />
            ) : editingLog && canEdit ? (
              <EditLogForm
                log={editingLog}
                onUpdateLog={updateLog}
                onDeleteLog={deleteLog}
                onCancel={() => setEditingLog(null)}
              />
            ) : (
              <>
                {/*
                    <div><SimpleHealthIndicator baby={selectedBaby} /></div>
                */}

                
                <div>
                  {canEdit &&  
                    <div>
                        {!showAddLogForm && (
                            <Button
                                type="submit"
                                onClick={() => setShowAddLogForm(true)}
                                className="mb-4 w-full bg-blue-600 hover:bg-blue-700 text-white"
                                >
                                <Plus size={32} strokeWidth={3} className="h-4 w-4 mr-2" /> Ajouter une activité
                            </Button>
                        )}
                        {showAddLogForm && <AddLogForm onAddLog={addLog} />}
                    </div>}
                  {!canEdit && (
                    <div className="text-center py-8">
                      <p className="text-gray-500 dark:text-gray-400 mb-4">Mode lecture seule</p>
                      <p className="text-sm text-gray-400 dark:text-gray-500">
                        Vous pouvez consulter les logs mais pas en ajouter de nouveaux
                      </p>
                    </div>
                  )}
                </div>
                <Card className="dark:bg-gray-800 dark:border-gray-700">
                  <CardHeader>
                    <CardTitle className="dark:text-gray-100">Journal d’activités ({selectedBaby.name})</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <LogsTable logs={selectedBaby.logs} onEditLog={canEdit ? setEditingLog : undefined} />
                  </CardContent>
                </Card>
              </>
            )}
          </div>
        ) : babies.length === 0 ? (
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="text-center py-12">
              <p className="text-gray-500 dark:text-gray-400 mb-4">Aucun bébé ajouté pour le moment</p>
              {canEdit ? (
                <p className="text-sm text-gray-400 dark:text-gray-500">
                  Ajoutez un bébé pour commencer à enregistrer ses activités
                </p>
              ) : (
                <p className="text-sm text-gray-400 dark:text-gray-500">
                  Le propriétaire de cette room n'a pas encore ajouté de bébé
                </p>
              )}
            </CardContent>
          </Card>
        ) : null}

        <RoomNameDialog
          open={roomNameDialogOpen}
          onOpenChange={setRoomNameDialogOpen}
          onConfirm={updateRoomName}
          defaultName={room.name}
          title="Modifier le nom de la room"
          description="Modifiez le nom de votre room pour l'identifier plus facilement"
        />
      </div>
    </div>
  )
}
