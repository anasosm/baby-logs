"use client";

import type React from "react";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getCurrentLocalDateTime } from "@/utils/date-helpers";
import { Trash2 } from "lucide-react";

interface BabyLog {
  id: string;
  timestamp: string;
  milkQuantity: number;
  milkType: "formule" | "maternel";
  pipi: boolean;
  caca: boolean;
  remarque: string;
  poids: number;
}

interface EditLogFormProps {
  log: BabyLog;
  onUpdateLog: (log: BabyLog) => void;
  onDeleteLog?: (logId: string) => void;
  onCancel: () => void;
}

export default function EditLogForm({ log, onUpdateLog, onDeleteLog, onCancel }: EditLogFormProps) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [milkQuantity, setMilkQuantity] = useState("");
  const [milkType, setMilkType] = useState<"formule" | "maternel">("formule");
  const [pipi, setPipi] = useState(false);
  const [caca, setCaca] = useState(false);
  const [remarque, setRemarque] = useState("");
  const [poids, setPoids] = useState("");

  useEffect(() => {
    const [initDate, initTime] = log.timestamp.split("T");
    setDate(initDate);
    setTime(initTime.slice(0, 5));
    setMilkQuantity(log.milkQuantity.toString());
    setMilkType(log.milkType as "formule" | "maternel");
    setPipi(log.pipi);
    setCaca(log.caca);
    setRemarque(log.remarque || "");
    setPoids(log.poids?.toString() || "");
  }, [log]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const updatedLog: BabyLog = {
      ...log,
      timestamp: `${date}T${time}`,
      milkQuantity: Number.parseInt(milkQuantity) || 0,
      milkType,
      pipi,
      caca,
      remarque: remarque.trim(),
      poids: Number.parseInt(poids) || 0,
    };

    onUpdateLog(updatedLog);
  };

  const handleDelete = () => {
    if (onDeleteLog && confirm("Êtes-vous sûr de vouloir supprimer ce log ?")) {
      onDeleteLog(log.id);
    }
  };

  const setCurrentDateTime = () => {
    const now = getCurrentLocalDateTime().split("T");
    setDate(now[0]);
    setTime(now[1]);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Modifier le log</CardTitle>
      </CardHeader>
      <CardContent className="pt-2">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Date et heure</Label>
            <div className="flex gap-2">
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
              <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} required />
              <Button type="button" variant="outline" onClick={setCurrentDateTime} className="whitespace-nowrap">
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

          <div>
            <Label>Type de lait</Label>
            <Select value={milkType} onValueChange={(value: "formule" | "maternel") => setMilkType(value)}>
              <SelectTrigger>
                <SelectValue placeholder="Choisir un type de lait">
                    {milkType === "maternel" ? "Lait maternel" : "Lait en formule"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="maternel">Lait maternel</SelectItem>
                <SelectItem value="formule">Lait en formule</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-4">
            <Badge variant={pipi ? "default" : "outline"} onClick={() => setPipi(!pipi)} className={`cursor-pointer px-3 py-2 text-sm dark:bg-gray-700 dark:text-gray-100`}>
              💧 A fait pipi
            </Badge>
            <Badge variant={caca ? "default" : "outline"} onClick={() => setCaca(!caca)} className={`cursor-pointer px-3 py-2 text-sm dark:bg-gray-700 dark:text-gray-100`}>
              💩 A fait caca
            </Badge>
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

          <div>
            <Label htmlFor="edit-remarque">Remarque importante (optionnel)</Label>
            <Input
              id="edit-remarque"
              placeholder="Ex: Bébé agité, a bien dormi après..."
              value={remarque}
              onChange={(e) => setRemarque(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" className="flex-1">
              Sauvegarder
            </Button>
            <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
              Annuler
            </Button>
            {onDeleteLog && (
              <Button type="button" variant="destructive" onClick={handleDelete} title="Supprimer ce log">
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
