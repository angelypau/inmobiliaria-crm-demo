"use client";

import { useState } from "react";
import { Plus, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { EmptyState } from "@/components/shared/EmptyState";
import { Badge } from "@/components/ui/badge";
import { AgentForm } from "./AgentForm";
import type { Agent } from "@/types";

export function AgentsTable({ agents }: { agents: Agent[] }) {
  const [formOpen, setFormOpen] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-muted-foreground">{agents.length} personas en el equipo</p>
        <Button onClick={() => setFormOpen(true)} className="cursor-pointer">
          <Plus className="h-4 w-4 mr-1" /> Nuevo agente
        </Button>
      </div>

      {agents.length === 0 ? (
        <EmptyState
          icon={UserRound}
          title="Sin agentes"
          description="Añade a las personas de tu equipo para poder asignarles propiedades, leads y visitas."
          actionLabel="Nuevo agente"
          onAction={() => setFormOpen(true)}
        />
      ) : (
        <div className="rounded-lg border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Rol</TableHead>
                <TableHead>Contacto</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {agents.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="font-medium flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: a.color }} />
                    {a.fullName}
                  </TableCell>
                  <TableCell className="capitalize">{a.role}</TableCell>
                  <TableCell>{a.email || a.phone || "-"}</TableCell>
                  <TableCell>
                    <Badge variant={a.active ? "default" : "outline"}>{a.active ? "Activo" : "Inactivo"}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <AgentForm open={formOpen} onOpenChange={setFormOpen} />
    </div>
  );
}
