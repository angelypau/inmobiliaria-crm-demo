"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { LeadCard } from "./LeadCard";
import type { LeadTemperature, OperationType } from "@/types";

interface LeadItem {
  id: string;
  fullName: string;
  temperature: LeadTemperature;
  score: number;
  budgetMinCents: number | null;
  budgetMaxCents: number | null;
  operationType: OperationType;
}

interface KanbanColumnProps {
  id: string;
  name: string;
  color: string;
  leads: LeadItem[];
}

export function KanbanColumn({ id, name, color, leads }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col min-w-[280px] w-[280px] rounded-lg bg-muted/50 transition-colors ${isOver ? "bg-muted" : ""}`}
    >
      <div className="flex items-center gap-2 p-3 border-b">
        <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: color }} />
        <h3 className="text-sm font-semibold flex-1 truncate">{name}</h3>
        <span className="text-xs text-muted-foreground bg-background rounded-full px-2 py-0.5">{leads.length}</span>
      </div>

      <SortableContext items={leads.map((l) => l.id)} strategy={verticalListSortingStrategy}>
        <div className="flex-1 p-2 space-y-2 min-h-[100px] overflow-y-auto">
          {leads.map((lead) => (
            <LeadCard key={lead.id} {...lead} />
          ))}
        </div>
      </SortableContext>
    </div>
  );
}
