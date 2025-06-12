"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatDateTimeFrench } from "@/utils/date-helpers"
import { Trash2 } from "lucide-react"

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

interface EditLogFormProps {
  log: BabyLog
  onUpdateLog: (log: BabyLog) => void
  onDeleteLog?: (logId: string) => void
  onCancel: () => void
}

export default function EditLogForm({ log, onUpdateLog, onDeleteLog, onCancel }: EditLogFormProps) {
  const [timestamp, setTimestamp] = useState("")
  const [milkQuantity, setMilkQuantity] = useState("")
  const [milkType, setMilkType] = useState<"maternel" | "formule">("maternel")
  const [pipi, setPipi] = useState(false)
  const [caca, setCaca] = useState(false)
  const [remarque, setRemarque] = useState("")
  const [poids, setPoids] = useState("")

  useEffect(() => {
    // Initialize form with existing log data
    setTimestamp(log.timestamp.slice(0, 16)) // Format for datetime-local input
    setMilkQuantity(log.milkQuantity.toString())
    setMilkType(log.milkType)
    setPipi(log.pipi)
    setCaca(log.caca)
    setRemarque(log.remarque || "")
    setPoids(log.poids?.toString() || "")
  }, [log])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    const updatedLog: BabyLog = {
      ...log,
      timestamp,
      milkQuantity: Number.parseInt(milkQuantity) || 0,
      milkType,
      pipi,
      caca,
      remarque: remarque.trim(),
      poids: Number.parseInt(poids) || 0,
    }

    onUpdateLog(updatedLog)
  }

  const handleDelete = () => {
    if (onDeleteLog && confirm("Êtes-vous sûr de vouloir supprimer ce log ?")) {
      onDeleteLog(log.id)
    }
  }

  const formatDateTime = (timestamp: string) => {
    const { date, time } = formatDateTimeFrench(timestamp)
    return `${date} à ${time}`
  }

  const setCurrentDateTime = () => {
    const now = new Date()
    const localDateTime = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
    setTimestamp(localDateTime)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Modifier le log du {formatDateTime(log.timestamp)}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="edit-timestamp">Date et heure</Label>
              <div className="flex gap-2">
                <Input
                  id="edit-timestamp"
                  type="datetime-local"
                  value={timestamp}
                  onChange={(e) => setTimestamp(e.target.value)}
                  required
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={setCurrentDateTime}
                  className="px-3 whitespace-nowrap"
                >
                  Now
                </Button>
              </div>
            </div>

            <div>
              <Label htmlFor="edit-milkQuantity">Quantité de lait (ml)</Label>
              <Input
                id="edit-milkQuantity"
                type="number"
                placeholder="Ex: 120"
                value={milkQuantity}
                onChange={(e) => setMilkQuantity(e.target.value)}
                min="0"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="edit-milkType">Type de lait</Label>
            <Select value={milkType} onValueChange={(value: "maternel" | "formule") => setMilkType(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="maternel">Lait maternel</SelectItem>
                <SelectItem value="formule">Lait en formule</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="edit-remarque">Remarque importante (optionnel)</Label>
            <Input
              id="edit-remarque"
              placeholder="Ex: Bébé agité, a bien dormi après..."
              value={remarque}
              onChange={(e) => setRemarque(e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="edit-poids">Poids (grammes)</Label>
            <Input
              id="edit-poids"
              type="number"
              placeholder="Ex: 3250"
              value={poids}
              onChange={(e) => setPoids(e.target.value)}
              min="0"
            />
          </div>

          <div className="flex gap-6">
            <div className="flex items-center space-x-2">
              <Checkbox id="edit-pipi" checked={pipi} onCheckedChange={(checked) => setPipi(checked as boolean)} />
              <Label htmlFor="edit-pipi">Pipi</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox id="edit-caca" checked={caca} onCheckedChange={(checked) => setCaca(checked as boolean)} />
              <Label htmlFor="edit-caca">Caca</Label>
            </div>
          </div>

          <div className="flex gap-2">
            <Button type="submit" className="flex-1">
              Sauvegarder les modifications
            </Button>
            <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
              Annuler
            </Button>
            {onDeleteLog && (
              <Button
                type="button"
                variant="destructive"
                onClick={handleDelete}
                className="px-3"
                title="Supprimer ce log"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
