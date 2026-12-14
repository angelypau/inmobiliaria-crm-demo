"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { formatDate, formatTime } from "@/lib/constants";
import type { LeadEventType } from "@/types";

interface LeadEventRow {
  id: string;
  eventType: string;
  description: string;
  createdAt: string | Date;
}

const EVENT_TYPE_LABELS: Record<LeadEventType, string> = {
  nota: "Nota",
  llamada: "Llamada",
  email: "Email",
  cambio_etapa: "Cambio de etapa",
  visita: "Visita",
};

export function LeadEventsPanel({ leadId, events }: { leadId: string; events: LeadEventRow[] }) {
  const router = useRouter();
  const [eventType, setEventType] = useState<LeadEventType>("nota");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function addEvent() {
    if (!description.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/leads/${leadId}/events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventType, description }),
      });
      if (!res.ok) {
        toast.error("No se pudo registrar la interacción");
        return;
      }
      setDescription("");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="p-4 space-y-4">
      <p className="text-sm font-medium">Historial de interacciones</p>

      <div className="space-y-2">
        <Select value={eventType} onValueChange={(v) => setEventType(v as LeadEventType)}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(EVENT_TYPE_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Textarea
          placeholder="Qué ha pasado con este lead..."
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <Button size="sm" className="cursor-pointer" disabled={submitting} onClick={addEvent}>
          {submitting ? "Guardando..." : "Registrar"}
        </Button>
      </div>

      <div className="space-y-3 pt-2 border-t">
        {events.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin interacciones registradas todavía.</p>
        ) : (
          events.map((e) => (
            <div key={e.id} className="text-sm">
              <p>
                <span className="font-medium">{EVENT_TYPE_LABELS[e.eventType as LeadEventType] ?? e.eventType}</span>{" "}
                <span className="text-muted-foreground">
                  · {formatDate(e.createdAt)} {formatTime(e.createdAt)}
                </span>
              </p>
              <p className="text-muted-foreground">{e.description}</p>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
