"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { KanbanBoard } from "./KanbanBoard";
import { LeadForm } from "./LeadForm";
import type { PipelineColumn } from "@/types";

export function LeadsPageClient({ columns }: { columns: PipelineColumn[] }) {
  const [formOpen, setFormOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Leads</h1>
          <p className="text-muted-foreground">Arrastra las tarjetas entre columnas para cambiar de etapa</p>
        </div>
        <Button onClick={() => setFormOpen(true)} className="cursor-pointer">
          <Plus className="h-4 w-4 mr-1" /> Nuevo lead
        </Button>
      </div>

      <KanbanBoard initialColumns={columns} />

      <LeadForm open={formOpen} onOpenChange={setFormOpen} />
    </div>
  );
}
