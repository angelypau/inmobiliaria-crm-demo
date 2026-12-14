"use client";

import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { formatCurrency, LEAD_TEMPERATURE_CONFIG } from "@/lib/constants";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { LeadTemperature, OperationType } from "@/types";

interface LeadCardProps {
  id: string;
  fullName: string;
  temperature: LeadTemperature;
  score: number;
  budgetMinCents: number | null;
  budgetMaxCents: number | null;
  operationType: OperationType;
}

export function LeadCard({ id, fullName, temperature, score, budgetMinCents, budgetMaxCents, operationType }: LeadCardProps) {
  const router = useRouter();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const budgetLabel =
    budgetMinCents != null && budgetMaxCents != null
      ? `${formatCurrency(budgetMinCents)} - ${formatCurrency(budgetMaxCents)}`
      : null;

  return (
    <Card
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => router.push(`/leads/${id}`)}
      className="p-3 cursor-grab active:cursor-grabbing hover:shadow-md transition-shadow"
    >
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium leading-tight">{fullName}</p>
          <StatusBadge {...LEAD_TEMPERATURE_CONFIG[temperature]} size="sm" />
        </div>
        {budgetLabel && <p className="text-xs text-muted-foreground">{budgetLabel}</p>}
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="capitalize">{operationType}</span>
          <span>Score {score}</span>
        </div>
      </div>
    </Card>
  );
}
