"use client";

import { useState, useCallback, useRef } from "react";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from "@dnd-kit/core";
import { KanbanColumn } from "./KanbanColumn";
import { LeadCard } from "./LeadCard";
import { toast } from "sonner";
import type { PipelineColumn } from "@/types";

export function KanbanBoard({ initialColumns }: { initialColumns: PipelineColumn[] }) {
  const [columns, setColumns] = useState(initialColumns);
  const [activeId, setActiveId] = useState<string | null>(null);
  const columnsSnapshot = useRef<PipelineColumn[]>(initialColumns);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const activeLead = activeId ? columns.flatMap((col) => col.leads).find((l) => l.id === activeId) : null;

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      setActiveId(event.active.id as string);
      columnsSnapshot.current = columns;
    },
    [columns]
  );

  const handleDragOver = useCallback(
    (event: DragOverEvent) => {
      const { active, over } = event;
      if (!over) return;

      const activeId = active.id as string;
      const overId = over.id as string;

      const activeColumn = columns.find((col) => col.leads.some((l) => l.id === activeId));
      const overColumn = columns.find((col) => col.id === overId) || columns.find((col) => col.leads.some((l) => l.id === overId));

      if (!activeColumn || !overColumn || activeColumn.id === overColumn.id) return;

      setColumns((prev) => {
        const activeLead = activeColumn.leads.find((l) => l.id === activeId);
        if (!activeLead) return prev;

        return prev.map((col) => {
          if (col.id === activeColumn.id) {
            return { ...col, leads: col.leads.filter((l) => l.id !== activeId) };
          }
          if (col.id === overColumn.id) {
            return { ...col, leads: [...col.leads, activeLead] };
          }
          return col;
        });
      });
    },
    [columns]
  );

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      const { active, over } = event;
      setActiveId(null);
      if (!over) return;

      const activeId = active.id as string;
      const overColumn = columns.find((col) => col.id === over.id) || columns.find((col) => col.leads.some((l) => l.id === over.id));
      if (!overColumn) return;

      try {
        const res = await fetch("/api/pipeline", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ leadId: activeId, stageId: overColumn.id }),
        });
        if (!res.ok) throw new Error("API error");
      } catch {
        setColumns(columnsSnapshot.current);
        toast.error("Error al mover el lead. Se revirtió el cambio.");
      }
    },
    [columns]
  );

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 overflow-x-auto pb-4">
        {columns.map((column) => (
          <KanbanColumn key={column.id} id={column.id} name={column.name} color={column.color} leads={column.leads} />
        ))}
      </div>

      <DragOverlay>{activeLead ? <LeadCard {...activeLead} /> : null}</DragOverlay>
    </DndContext>
  );
}
