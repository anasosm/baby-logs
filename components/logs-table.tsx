"use client"

import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Check, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Edit2 } from "lucide-react"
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

export default function LogsTable({ logs, onEditLog }: LogsTableProps) {
  // Vérifier que logs est un tableau valide
  const validLogs = Array.isArray(logs) ? logs.filter((log) => log && typeof log === "object") : []

  // Trier les logs valides
  const sortedLogs = [...validLogs].sort((a, b) => {
    try {
      return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    } catch (e) {
      return 0
    }
  })

  const formatDateTime = formatDateTimeFrench

  if (sortedLogs.length === 0) {
    return <div className="text-center py-8 text-gray-500 dark:text-gray-400">Aucun log enregistré pour ce bébé</div>
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="dark:text-gray-300">Date</TableHead>
            <TableHead className="dark:text-gray-300">Heure</TableHead>
            <TableHead className="dark:text-gray-300">Lait (ml)</TableHead>
            <TableHead className="dark:text-gray-300">Type</TableHead>
            <TableHead className="dark:text-gray-300">Poids (g)</TableHead>
            <TableHead className="text-center dark:text-gray-300">Pipi</TableHead>
            <TableHead className="text-center dark:text-gray-300">Caca</TableHead>
            <TableHead className="dark:text-gray-300">Remarque</TableHead>
            {onEditLog && <TableHead className="text-center dark:text-gray-300">Actions</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedLogs
            .map((log) => {
              try {
                const { date, time } = formatDateTime(log.timestamp)
                return (
                  <TableRow key={log.id} className="dark:border-gray-700">
                    <TableCell className="font-medium dark:text-gray-100">{date}</TableCell>
                    <TableCell className="dark:text-gray-100">{time}</TableCell>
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
                        <Button variant="ghost" size="sm" onClick={() => onEditLog(log)} className="h-8 w-8 p-0">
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
            })
            .filter(Boolean)}
        </TableBody>
      </Table>
    </div>
  )
}
