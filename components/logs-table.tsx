"use client"

import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Check, X, Edit2 } from "lucide-react"
import { Button } from "@/components/ui/button"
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
  onEditLog?: (log: BabyLog) => void
}

interface DayGroup {
  date: string
  logs: BabyLog[]
  totals: {
    milk: number
    pipi: number
    caca: number
  }
}

export default function LogsTable({ logs, onEditLog }: LogsTableProps) {
  // Vérifier que logs est un tableau valide
  const validLogs = Array.isArray(logs) ? logs.filter((log) => log && typeof log === "object") : []

  // Trier les logs valides par timestamp décroissant
  const sortedLogs = [...validLogs].sort((a, b) => {
    try {
      return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    } catch (e) {
      return 0
    }
  })

  // Grouper les logs par jour
  const groupedByDay: DayGroup[] = []
  const dayMap = new Map<string, DayGroup>()

  sortedLogs.forEach((log) => {
    try {
      const { date } = formatDateTimeFrench(log.timestamp)

      if (!dayMap.has(date)) {
        const dayGroup: DayGroup = {
          date,
          logs: [],
          totals: {
            milk: 0,
            pipi: 0,
            caca: 0,
          },
        }
        dayMap.set(date, dayGroup)
        groupedByDay.push(dayGroup)
      }

      const dayGroup = dayMap.get(date)!
      dayGroup.logs.push(log)

      // Calculer les totaux
      dayGroup.totals.milk += log.milkQuantity || 0
      dayGroup.totals.pipi += log.pipi ? 1 : 0
      dayGroup.totals.caca += log.caca ? 1 : 0
    } catch (error) {
      console.error("Error processing log:", error)
    }
  })

  if (groupedByDay.length === 0) {
    return <div className="text-center py-8 text-gray-500 dark:text-gray-400">Aucun log enregistré pour ce bébé</div>
  }

  return (
    <div className="space-y-6">
      {groupedByDay.map((dayGroup) => (
        <div key={dayGroup.date} className="space-y-3">
          {/* En-tête du jour avec totaux */}
          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border">
            <h3 className="font-semibold text-lg dark:text-gray-100">{dayGroup.date}</h3>
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-2">
                <span className="text-blue-600 dark:text-blue-400">🍼</span>
                <span className="dark:text-gray-300">{dayGroup.totals.milk} ml</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-yellow-600 dark:text-yellow-400">💧</span>
                <span className="dark:text-gray-300">{dayGroup.totals.pipi}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-brown-600 dark:text-orange-400">💩</span>
                <span className="dark:text-gray-300">{dayGroup.totals.caca}</span>
              </div>
            </div>
          </div>

          {/* Tableau des logs pour ce jour */}
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="dark:text-gray-300">Heure</TableHead>
                  <TableHead className="dark:text-gray-300">Lait (ml)</TableHead>
                  <TableHead className="dark:text-gray-300">Type</TableHead>
                  <TableHead className="dark:text-gray-300">Poids (g)</TableHead>
                  <TableHead className="text-center dark:text-gray-300">Pipi</TableHead>
                  <TableHead className="text-center dark:text-gray-300">Caca</TableHead>
                  <TableHead className="dark:text-gray-300">Remarque</TableHead>
                  {onEditLog && <TableHead className="text-center dark:text-gray-300 w-16"></TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {dayGroup.logs.map((log) => {
                  try {
                    const { time } = formatDateTimeFrench(log.timestamp)
                    return (
                      <TableRow key={log.id} className="dark:border-gray-700">
                        <TableCell className="font-medium dark:text-gray-100">{time}</TableCell>
                        <TableCell className="dark:text-gray-100">
                          {log.milkQuantity > 0 ? `${log.milkQuantity} ml` : "-"}
                        </TableCell>
                        <TableCell>
                          {log.milkQuantity > 0 && (
                            <Badge variant={log.milkType === "maternel" ? "default" : "secondary"}>
                              {log.milkType === "maternel" ? "Maternel" : "Formule"}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="dark:text-gray-100">{log.poids > 0 ? `${log.poids} g` : "-"}</TableCell>
                        <TableCell className="text-center">
                          {log.pipi ? (
                            <Check className="h-4 w-4 text-green-600 mx-auto" />
                          ) : (
                            <X className="h-4 w-4 text-gray-300 mx-auto" />
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          {log.caca ? (
                            <Check className="h-4 w-4 text-green-600 mx-auto" />
                          ) : (
                            <X className="h-4 w-4 text-gray-300 mx-auto" />
                          )}
                        </TableCell>
                        <TableCell className="max-w-xs">
                          {log.remarque && (
                            <span className="text-sm text-gray-600 dark:text-gray-300 italic">
                              {log.remarque.length > 50 ? `${log.remarque.substring(0, 50)}...` : log.remarque}
                            </span>
                          )}
                        </TableCell>
                        {onEditLog && (
                          <TableCell className="text-center">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onEditLog(log)}
                              className="h-8 w-8 p-0 hover:bg-gray-100 dark:hover:bg-gray-700"
                              title="Modifier ce log"
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        )}
                      </TableRow>
                    )
                  } catch (error) {
                    console.error("Error rendering log row:", error)
                    return null
                  }
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      ))}
    </div>
  )
}
