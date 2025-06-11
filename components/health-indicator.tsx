"use client"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertTriangle, CheckCircle, Info } from "lucide-react"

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

interface HealthIndicatorProps {
  baby: Baby
}

export default function HealthIndicator({ baby }: HealthIndicatorProps) {
  try {
    const analyzeHealth = () => {
      // Vérifier que baby et baby.logs existent
      if (!baby || !baby.logs || !Array.isArray(baby.logs)) {
        return {
          status: "info",
          title: "Pas assez de données",
          description: "Ajoutez des logs pour obtenir une analyse de santé",
          icon: Info,
          color: "text-blue-600 dark:text-blue-400",
          bgColor: "bg-blue-50 dark:bg-blue-900/20",
        }
      }

      const recentLogs = baby.logs
        .filter((log) => log && typeof log === "object") // Vérifier que chaque log est valide
        .sort((a, b) => {
          try {
            return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
          } catch (e) {
            return 0
          }
        })
        .slice(0, 10) // Derniers 10 logs

      if (recentLogs.length === 0) {
        return {
          status: "info",
          title: "Pas assez de données",
          description: "Ajoutez des logs pour obtenir une analyse de santé",
          icon: Info,
          color: "text-blue-600 dark:text-blue-400",
          bgColor: "bg-blue-50 dark:bg-blue-900/20",
        }
      }

      const concerns = []
      const positives = []

      // Analyse du poids
      const weightsLogs = recentLogs.filter((log) => log.poids > 0)
      if (weightsLogs.length >= 2) {
        const latestWeight = weightsLogs[0].poids
        const previousWeight = weightsLogs[1].poids
        const weightChange = latestWeight - previousWeight

        if (weightChange < -100) {
          concerns.push("Perte de poids significative détectée")
        } else if (weightChange > 0) {
          positives.push("Prise de poids positive")
        }
      }

      // Analyse de l'alimentation
      const feedingLogs = recentLogs.filter((log) => log.milkQuantity > 0)
      if (feedingLogs.length > 0) {
        const avgMilk = feedingLogs.reduce((sum, log) => sum + log.milkQuantity, 0) / feedingLogs.length

        if (baby.semainesGestation && baby.semainesGestation < 37) {
          // Bébé prématuré - besoins différents
          if (avgMilk < 60) {
            concerns.push("Quantité de lait faible pour un bébé prématuré")
          }
        } else {
          // Bébé à terme
          if (avgMilk < 80) {
            concerns.push("Quantité de lait possiblement insuffisante")
          } else if (avgMilk > 120) {
            positives.push("Bonne prise alimentaire")
          }
        }
      }

      // Analyse des selles et urines
      const pipiFrequency = recentLogs.filter((log) => log.pipi).length / Math.max(recentLogs.length, 1)
      const cacaFrequency = recentLogs.filter((log) => log.caca).length / Math.max(recentLogs.length, 1)

      if (pipiFrequency < 0.3) {
        concerns.push("Fréquence des urines possiblement faible")
      }

      if (cacaFrequency < 0.2) {
        concerns.push("Fréquence des selles possiblement faible")
      }

      // Analyse des remarques
      const concerningRemarks = recentLogs.filter(
        (log) =>
          log.remarque &&
          (log.remarque.toLowerCase().includes("agité") ||
            log.remarque.toLowerCase().includes("pleure") ||
            log.remarque.toLowerCase().includes("difficile") ||
            log.remarque.toLowerCase().includes("refuse")),
      )

      if (concerningRemarks.length > recentLogs.length * 0.5) {
        concerns.push("Plusieurs remarques préoccupantes récentes")
      }

      // Déterminer le statut global
      if (concerns.length >= 3) {
        return {
          status: "warning",
          title: "À surveiller",
          description: `${concerns.length} point${concerns.length > 1 ? "s" : ""} nécessite${concerns.length > 1 ? "nt" : ""} une attention`,
          details: concerns,
          icon: AlertTriangle,
          color: "text-orange-600 dark:text-orange-400",
          bgColor: "bg-orange-50 dark:bg-orange-900/20",
        }
      } else if (concerns.length >= 1) {
        return {
          status: "caution",
          title: "Surveillance légère",
          description: "Quelques points à surveiller",
          details: concerns,
          icon: Info,
          color: "text-yellow-600 dark:text-yellow-400",
          bgColor: "bg-yellow-50 dark:bg-yellow-900/20",
        }
      } else {
        return {
          status: "good",
          title: "Développement normal",
          description: "Les indicateurs semblent positifs",
          details: positives,
          icon: CheckCircle,
          color: "text-green-600 dark:text-green-400",
          bgColor: "bg-green-50 dark:bg-green-900/20",
        }
      }
    }

    const healthAnalysis = analyzeHealth()
    const Icon = healthAnalysis.icon

    return (
      <Card className={`dark:bg-gray-800 dark:border-gray-700 ${healthAnalysis.bgColor}`}>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Icon className={`h-4 w-4 ${healthAnalysis.color}`} />
            Indicateur de santé
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge
                variant={
                  healthAnalysis.status === "good"
                    ? "default"
                    : healthAnalysis.status === "warning"
                      ? "destructive"
                      : "secondary"
                }
              >
                {healthAnalysis.title}
              </Badge>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-300">{healthAnalysis.description}</p>
            {healthAnalysis.details && healthAnalysis.details.length > 0 && (
              <ul className="text-xs space-y-1 mt-2">
                {healthAnalysis.details.map((detail, index) => (
                  <li key={index} className="flex items-start gap-1">
                    <span className="text-gray-400 dark:text-gray-500">•</span>
                    <span>{detail}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </CardContent>
      </Card>
    )
  } catch (error) {
    console.error("Error rendering HealthIndicator:", error)
    return (
      <Card className="dark:bg-gray-800 dark:border-gray-700 bg-red-50 dark:bg-red-900/20">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400" />
            Erreur d'affichage
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-600 dark:text-gray-300">Impossible d'afficher l'indicateur de santé</p>
        </CardContent>
      </Card>
    )
  }
}
