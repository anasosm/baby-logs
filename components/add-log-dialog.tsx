"use client"

import type React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { getCurrentLocalDateTime } from "@/utils/date-helpers"
import { Plus } from "lucide-react"

interface BabyLog {
  timestamp: string
  milkQuantity: number
  milkType: "maternel" | "formule"
  pipi: boolean
  caca: boolean
  remarque: string
  poids: number
}

interface AddLogDialogProps {
  onAddLog: (log: BabyLog) => void
  babyName: string
}

export default function AddLogDialog({ onAddLog, babyName }: AddLogDialogProps) {
  const [open, setOpen] = useState(false)
  const [timestamp, setTimestamp] = useState(() => getCurrentLocalDateTime())
  const [milkQuantity, setMilkQuantity] = useState("")
  const [milkType, setMilkType] = useState<"maternel" | "formule">("maternel")
  const [pipi, setPipi] = useState(false)
  const [caca, setCaca] = useState(false)
  const [remarque, setRemarque] = useState("")
  const [poids, setPoids] = useState("")

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    const log: BabyLog = {
      timestamp,
      milkQuantity: Number.parseInt(milkQuantity) || 0,
      milkType,
      pipi,
      caca,
      remarque: remarque.trim(),
      poids: Number.parseInt(poids) || 0,
    }

    onAddLog(log)

    // Reset form but keep timestamp close to current time
    setTimestamp(getCurrentLocalDateTime())
    setMilkQuantity("")
    setPipi(false)
    setCaca(false)
    setRemarque("")
    setPoids("")
    setOpen(false)
  }

  const setCurrentDateTime = () => {
    setTimestamp(getCurrentLocalDateTime())
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Ajouter un log
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Ajouter un log pour {babyName}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="timestamp">Date et heure</Label>
              <div className="flex gap-2">
                <Input
                  id="timestamp"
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
              <Label htmlFor="milkQuantity">Quantité de lait (ml)</Label>
              <Input
                id="milkQuantity"
                type="number"
                placeholder="Ex: 120"
                value={milkQuantity}
                onChange={(e) => setMilkQuantity(e.target.value)}
                min="0"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="milkType">Type de lait</Label>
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
            <Label htmlFor="remarque">Remarque importante (optionnel)</Label>
            <Input
              id="remarque"
              placeholder="Ex: Bébé agité, a bien dormi après..."
              value={remarque}
              onChange={(e) => setRemarque(e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="poids">Poids (grammes)</Label>
            <Input
              id="poids"
              type="number"
              placeholder="Ex: 3250"
              value={poids}
              onChange={(e) => setPoids(e.target.value)}
              min="0"
            />
          </div>

          <div className="flex gap-6">
            <div className="flex items-center space-x-2">
              <Checkbox id="pipi" checked={pipi} onCheckedChange={(checked) => setPipi(checked as boolean)} />
              <Label htmlFor="pipi">Pipi</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox id="caca" checked={caca} onCheckedChange={(checked) => setCaca(checked as boolean)} />
              <Label htmlFor="caca">Caca</Label>
            </div>
          </div>

          <div className="flex gap-2 pt-4">
            <Button type="submit" className="flex-1">
              Ajouter le log
            </Button>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} className="flex-1">
              Annuler
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
