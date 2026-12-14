"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { EmptyState } from "@/components/shared/EmptyState";
import { VisitForm } from "./VisitForm";
import { formatDate, formatTime, VISIT_STATUS_CONFIG } from "@/lib/constants";
import type { VisitStatus } from "@/types";

interface VisitRow {
  id: string;
  scheduledAt: string | Date;
  status: VisitStatus;
  leadName: string | null;
  propertyTitle: string | null;
}

export function VisitsTable({ visits }: { visits: VisitRow[] }) {
  const router = useRouter();
  const [formOpen, setFormOpen] = useState(false);

  async function updateStatus(id: string, status: VisitStatus) {
    const res = await fetch(`/api/visits/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      toast.error("No se pudo actualizar la visita");
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-muted-foreground">{visits.length} visitas registradas</p>
        <Button onClick={() => setFormOpen(true)} className="cursor-pointer">
          <Plus className="h-4 w-4 mr-1" /> Nueva visita
        </Button>
      </div>

      {visits.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="Sin visitas"
          description="Agenda la primera visita entre un lead y una propiedad."
          actionLabel="Nueva visita"
          onAction={() => setFormOpen(true)}
        />
      ) : (
        <div className="rounded-lg border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Lead</TableHead>
                <TableHead>Propiedad</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visits.map((v) => (
                <TableRow key={v.id}>
                  <TableCell>
                    {formatDate(v.scheduledAt)} · {formatTime(v.scheduledAt)}
                  </TableCell>
                  <TableCell>{v.leadName || "-"}</TableCell>
                  <TableCell>{v.propertyTitle || "-"}</TableCell>
                  <TableCell>
                    <StatusBadge size="sm" {...VISIT_STATUS_CONFIG[v.status]} />
                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    {v.status === "agendada" && (
                      <>
                        <Button size="sm" variant="outline" className="cursor-pointer" onClick={() => updateStatus(v.id, "completada")}>
                          Completada
                        </Button>
                        <Button size="sm" variant="ghost" className="cursor-pointer" onClick={() => updateStatus(v.id, "cancelada")}>
                          Cancelar
                        </Button>
                      </>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <VisitForm open={formOpen} onOpenChange={setFormOpen} />
    </div>
  );
}
