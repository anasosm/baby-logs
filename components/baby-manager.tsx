"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Plus, Settings } from "lucide-react"

interface Baby {
  id: string
  name: string
  logs: any[]
}

interface BabyManagerProps {
  babies: Baby[]
  selectedBabyId: string | null
  onSelectBaby: (babyId: string) => void
  onAddBaby?: (name: string) => void
  onEditBaby?: (baby: Baby) => void
}

export default function BabyManager({ babies, selectedBabyId, onSelectBaby, onAddBaby, onEditBaby }: BabyManagerProps) {
  const [newBabyName, setNewBabyName] = useState("")
  const [isAdding, setIsAdding] = useState(false)

  const handleAddBaby = () => {
    if (newBabyName.trim() && onAddBaby) {
      onAddBaby(newBabyName.trim())
      setNewBabyName("")
      setIsAdding(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Existing babies */}
      {babies.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Sélectionner un bébé :</h3>
          <div className="flex flex-wrap gap-2">
            {babies.map((baby) => (
              <div key={baby.id} className="flex items-center gap-1">
                <Badge
                  variant={selectedBabyId === baby.id ? "default" : "secondary"}
                  className="cursor-pointer px-3 py-2 text-sm dark:bg-gray-700 dark:text-gray-100"
                  onClick={() => onSelectBaby(baby.id)}
                >
                  {baby.name}
                  <span className="ml-2 text-xs opacity-70">({baby.logs.length} logs)</span>
                </Badge>
                {onEditBaby && (
                  <Button variant="ghost" size="sm" onClick={() => onEditBaby(baby)} className="h-8 w-8 p-0">
                    <Settings className="h-3 w-3" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add new baby */}
      {onAddBaby && (
        <div>
          <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Ajouter un bébé :</h3>
          {isAdding ? (
            <div className="flex gap-2">
              <Input
                placeholder="Nom du bébé"
                value={newBabyName}
                onChange={(e) => setNewBabyName(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleAddBaby()}
                className="flex-1 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
                autoFocus
              />
              <Button onClick={handleAddBaby} disabled={!newBabyName.trim()}>
                Ajouter
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setIsAdding(false)
                  setNewBabyName("")
                }}
                className="dark:border-gray-600 dark:text-gray-100 dark:hover:bg-gray-700"
              >
                Annuler
              </Button>
            </div>
          ) : (
            <Button
              variant="outline"
              onClick={() => setIsAdding(true)}
              className="flex items-center gap-2 dark:border-gray-600 dark:text-gray-100 dark:hover:bg-gray-700"
            >
              <Plus className="h-4 w-4" />
              Ajouter un bébé
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
