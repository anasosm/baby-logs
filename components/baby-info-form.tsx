"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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

interface Baby {
  id: string
  name: string
  dateNaissance?: string
  semainesGestation?: number
  logs: any[]
}

interface BabyInfoFormProps {
  baby: Baby
  onUpdateBaby: (baby: Baby) => void
  onDeleteBaby: (babyId: string) => void
  onCancel: () => void
}

export default function BabyInfoForm({ baby, onUpdateBaby, onDeleteBaby, onCancel }: BabyInfoFormProps) {
  const [name, setName] = useState("")
  const [dateNaissance, setDateNaissance] = useState("")
  const [semainesGestation, setSemainesGestation] = useState("")
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)

  useEffect(() => {
    setName(baby.name)
    setDateNaissance(baby.dateNaissance || "")
    setSemainesGestation(baby.semainesGestation?.toString() || "")
  }, [baby])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!name.trim()) return

    const updatedBaby: Baby = {
      ...baby,
      name: name.trim(),
      dateNaissance: dateNaissance || undefined,
      semainesGestation: semainesGestation ? Number.parseFloat(semainesGestation) : undefined,
    }

    onUpdateBaby(updatedBaby)
  }

  const handleDelete = () => {
    onDeleteBaby(baby.id)
    setShowDeleteDialog(false)
  }

  const calculateAge = () => {
    if (!dateNaissance) return null

    const birth = new Date(dateNaissance)
    const now = new Date()
    const diffTime = Math.abs(now.getTime() - birth.getTime())
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))

    if (diffDays < 30) {
      return `${diffDays} jour${diffDays > 1 ? "s" : ""}`
    } else if (diffDays < 365) {
      const months = Math.floor(diffDays / 30)
      return `${months} mois`
    } else {
      const years = Math.floor(diffDays / 365)
      const remainingMonths = Math.floor((diffDays % 365) / 30)
      return `${years} an${years > 1 ? "s" : ""} ${remainingMonths > 0 ? `et ${remainingMonths} mois` : ""}`
    }
  }

  const getGestationStatus = () => {
    if (!semainesGestation) return null

    if (semainesGestation < 37) {
      return { status: "Prématuré", color: "text-orange-600", description: "Né avant 37 semaines" }
    } else if (semainesGestation >= 37 && semainesGestation < 42) {
      return { status: "À terme", color: "text-green-600", description: "Né entre 37 et 42 semaines" }
    } else {
      return { status: "Post-terme", color: "text-blue-600", description: "Né après 42 semaines" }
    }
  }

  const age = calculateAge()
  const gestationInfo = getGestationStatus()

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Modifier les informations de {baby.name}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="baby-name">Nom du bébé</Label>
              <Input
                id="baby-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nom du bébé"
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="date-naissance">Date de naissance</Label>
                <Input
                  id="date-naissance"
                  type="date"
                  value={dateNaissance}
                  onChange={(e) => setDateNaissance(e.target.value)}
                />
                {age && <p className="text-sm text-gray-600 mt-1">Âge: {age}</p>}
              </div>

              <div>
                <Label htmlFor="semaines-gestation">Semaines de gestation</Label>
                <Input
                  id="semaines-gestation"
                  type="number"
                  step="0.1"
                  min="20"
                  max="45"
                  value={semainesGestation}
                  onChange={(e) => setSemainesGestation(e.target.value)}
                  placeholder="Ex: 32.5"
                />
                {gestationInfo && (
                  <p className={`text-sm mt-1 ${gestationInfo.color}`}>
                    {gestationInfo.status} - {gestationInfo.description}
                  </p>
                )}
              </div>
            </div>

            <div className="flex gap-2">
              <Button type="submit" className="flex-1">
                Sauvegarder les modifications
              </Button>
              <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
                Annuler
              </Button>
            </div>
          </form>

          <div className="mt-6 pt-4 border-t">
            <Button variant="destructive" onClick={() => setShowDeleteDialog(true)} className="w-full">
              Supprimer ce bébé
            </Button>
            <p className="text-xs text-gray-500 mt-2 text-center">
              Cette action supprimera définitivement le bébé et tous ses logs
            </p>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer {baby.name} ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible. Tous les logs de {baby.name} seront définitivement supprimés.
              {baby.logs.length > 0 && (
                <span className="block mt-2 font-medium">
                  {baby.logs.length} log{baby.logs.length > 1 ? "s" : ""} sera{baby.logs.length > 1 ? "nt" : ""}{" "}
                  supprimé{baby.logs.length > 1 ? "s" : ""}.
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
              Supprimer définitivement
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
