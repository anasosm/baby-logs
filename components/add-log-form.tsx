"use client";

import type React from "react";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getCurrentLocalDateTime } from "@/utils/date-helpers";

interface BabyLog {
  timestamp: string;
  milkQuantity: number;
  milkType: "maternel" | "formule";
  pipi: boolean;
  caca: boolean;
  remarque: string;
  poids: number;
}

interface AddLogFormProps {
  onAddLog: (log: BabyLog) => void;
  onCancel: () => void;
}

export default function AddLogForm({ onAddLog, onCancel }: AddLogFormProps) {
  const [date, setDate] = useState(() => getCurrentLocalDateTime().split("T")[0]);
  const [time, setTime] = useState(() => getCurrentLocalDateTime().split("T")[1]);
  const [milkQuantity, setMilkQuantity] = useState("");
  const [milkType, setMilkType] = useState<"maternel" | "formule">("formule");
  const [pipi, setPipi] = useState(false);
  const [caca, setCaca] = useState(false);
  const [remarque, setRemarque] = useState("");
  const [poids, setPoids] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const localTimestamp = `${date}T${time}`;

    const log: BabyLog = {
      timestamp: localTimestamp,
      milkQuantity: Number.parseInt(milkQuantity) || 0,
      milkType,
      pipi,
      caca,
      remarque: remarque.trim(),
      poids: Number.parseInt(poids) || 0,
    };

    onAddLog(log);

    const now = getCurrentLocalDateTime().split("T");
    setDate(now[0]);
    setTime(now[1]);
    setMilkQuantity("");
    setPipi(false);
    setCaca(false);
    setRemarque("");
    setPoids("");
  };

  const setCurrentDateTime = () => {
    const now = getCurrentLocalDateTime().split("T");
    setDate(now[0]);
    setTime(now[1]);
  };

  return (
    <Card>
      <CardContent className="pt-6">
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
            <Label htmlFor="milkQuantity">Quantité de lait (ml)</Label>
            <Input id="milkQuantity" type="number" placeholder="Ex: 120" value={milkQuantity} onChange={(e) => setMilkQuantity(e.target.value)} min="0" />
          </div>

          <div className="mb-20">
            <Label>Type de lait</Label>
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

          <div className="flex gap-4">
            <Badge variant={pipi ? "default" : "outline"} onClick={() => setPipi(!pipi)} className={`cursor-pointer px-3 py-2 text-sm dark:bg-gray-700 dark:text-gray-100`}>
              💧 A fait pipi
            </Badge>
            <Badge variant={caca ? "default" : "outline"} onClick={() => setCaca(!caca)} className={`cursor-pointer px-3 py-2 text-sm dark:bg-gray-700 dark:text-gray-100`}>
              💩 A fait caca
            </Badge>
          </div>

          <div>
            <Label htmlFor="poids">Poids (grammes)</Label>
            <Input id="poids" type="number" placeholder="Ex: 3250" value={poids} onChange={(e) => setPoids(e.target.value)} min="0" />
          </div>

          <div>
            <Label htmlFor="remarque">Remarque importante (optionnel)</Label>
            <Input id="remarque" placeholder="Ex: Bébé agité, a bien dormi après..." value={remarque} onChange={(e) => setRemarque(e.target.value)} />
          </div>

          <Button type="submit" className="w-full">
            Ajouter l'entrée
          </Button>
          <Button type="button" variant="outline" onClick={onCancel} className="w-full">
            Annuler
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
