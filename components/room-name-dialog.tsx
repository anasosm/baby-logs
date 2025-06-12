"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useT } from "@/lib/i18n"

interface RoomNameDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (name: string) => void
  defaultName?: string
  title?: string
  description?: string
}

export default function RoomNameDialog({
  open,
  onOpenChange,
  onConfirm,
  defaultName = "",
  title,
  description,
}: RoomNameDialogProps) {
  const [roomName, setRoomName] = useState(defaultName)
  const t = useT()

  const handleConfirm = () => {
    if (roomName.trim()) {
      onConfirm(roomName.trim())
      onOpenChange(false)
    }
  }

  const handleCancel = () => {
    setRoomName(defaultName)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{title || t("room-name")}</DialogTitle>
          <DialogDescription>{description || t("room-name-description")}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="room-name" className="text-right">
              {t("room-name")}
            </Label>
            <Input
              id="room-name"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              className="col-span-3"
              placeholder={t("room-name-placeholder")}
              onKeyPress={(e) => e.key === "Enter" && handleConfirm()}
              autoFocus
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={handleCancel}>
            {t("cancel")}
          </Button>
          <Button onClick={handleConfirm} disabled={!roomName.trim()}>
            {t("confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
