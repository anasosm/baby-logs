"use client"

import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Edit2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { formatDateTimeFrench } from "@/utils/date-helpers"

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

interface LogsTableProps {
  logs: BabyLog[]
  onEditLog: (log: BabyLog) => void
  onDeleteLog: (log: BabyLog) => void
}

// Fonction pour grouper les logs par jour
function groupLogsByDay(logs: BabyLog[]) {
  const grouped: Record<string, BabyLog[]> = {}

  logs.forEach((log) => {
    // Extraire la date (sans l'heure)
    const date = new Date(log.timestamp).toLocaleDateString("fr-CA")

    if (!grouped[date]) {
      grouped[date] = []
    }

    grouped[date].push(log)
  })
    console.log('grouped', grouped)

  // Trier les jours par ordre décroissant (plus récent d'abord)
  return Object.entries(grouped)
    .sort(([dateA], [dateB]) => dateB.localeCompare(dateA))
    .map(([date, logs]) => ({
      date,
      logs: logs.sort((a, b) => b.timestamp.localeCompare(a.timestamp)), // Trier les logs par heure décroissante
      totals: {
        milk: logs.reduce((sum, log) => sum + (log.milkQuantity || 0), 0),
        pipi: logs.filter((log) => log.pipi).length,
        caca: logs.filter((log) => log.caca).length,
      },
    }))
}

function formatDateFrench(dateStr: string) {
  const [year, month, day] = dateStr.split("-");
  const date = new Date(Number(year), Number(month) - 1, Number(day)); // Date locale

  return date.toLocaleDateString("fr-FR", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}


export default function LogsTable({ logs, onEditLog, onDeleteLog }: LogsTableProps) {
  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>({})

  const groupedLogs = groupLogsByDay(logs)

  // Initialiser tous les jours comme étant développés par défaut
  if (Object.keys(expandedDays).length === 0 && groupedLogs.length > 0) {
    const initialState: Record<string, boolean> = {}
    groupedLogs.forEach((group) => {
      initialState[group.date] = true
    })
    setExpandedDays(initialState)
  }

  const toggleDay = (date: string) => {
    setExpandedDays((prev) => ({
      ...prev,
      [date]: !prev[date],
    }))
  }

  if (logs.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-muted-foreground">Aucun log pour le moment</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {groupedLogs.map((group) => (
        <Card key={group.date} className="overflow-hidden">
          <CardHeader className="bg-primary/10 py-2 px-4 cursor-pointer" onClick={() => toggleDay(group.date)}>
            <div className="flex justify-between items-center">
              <CardTitle className="text-lg font-medium">{formatDateFrench(group.date)}</CardTitle>
              <div className="flex gap-3">
                <Badge variant="outline" className="bg-blue-100 dark:bg-blue-900">
                  🍼 {group.totals.milk} ml
                </Badge>
                <Badge variant="outline" className="bg-yellow-100 dark:bg-yellow-900">
                  💧 {group.totals.pipi}
                </Badge>
                <Badge variant="outline" className="bg-amber-100 dark:bg-amber-900">
                  💩 {group.totals.caca}
                </Badge>
              </div>
            </div>
          </CardHeader>

          {expandedDays[group.date] && (
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Heure</TableHead>
                    <TableHead>Lait</TableHead>
                    <TableHead>Pipi/Caca</TableHead>
                    <TableHead>Remarque</TableHead>
                    <TableHead>Poids</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {group.logs.map((log) => {
                    const { time } = formatDateTimeFrench(log.timestamp)

                    return (
                      <TableRow key={log.id}>
                        <TableCell>{time}</TableCell>
                        <TableCell>
                          {log.milkQuantity > 0 && (
                            <span>
                              {log.milkQuantity} ml
                              <br />
                              <span className="text-xs text-muted-foreground">
                                {log.milkType === "maternel" ? "Maternel" : "Formule"}
                              </span>
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          {log.pipi && <span className="mr-2">💧</span>}
                          {log.caca && <span>💩</span>}
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate">{log.remarque}</TableCell>
                        <TableCell>{log.poids > 0 ? `${log.poids} g` : ""}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                             <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onEditLog(log)}
                              className="h-8 w-8 p-0 hover:bg-gray-100 dark:hover:bg-gray-700"
                              title="Modifier ce log"
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>
          )}
        </Card>
      ))}
    </div>
  )
}
