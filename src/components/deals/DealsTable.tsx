"use client";

import { useState } from "react";
import { Plus, Handshake } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { DealForm } from "./DealForm";
import { formatCurrency, formatDate, OPERATION_TYPE_CONFIG } from "@/lib/constants";
import type { OperationType } from "@/types";

interface DealRow {
  id: string;
  operationType: OperationType;
  closingPriceCents: number;
  commissionPercent: number;
  commissionAmountCents: number;
  closedAt: string | Date;
  propertyTitle: string | null;
  leadName: string | null;
  ownerName: string | null;
}

export function DealsTable({ deals }: { deals: DealRow[] }) {
  const [formOpen, setFormOpen] = useState(false);

  const totalCommission = deals.reduce((sum, d) => sum + d.commissionAmountCents, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-muted-foreground">
          {deals.length} cierres · comisión acumulada <span className="font-semibold text-foreground">{formatCurrency(totalCommission)}</span>
        </p>
        <Button onClick={() => setFormOpen(true)} className="cursor-pointer">
          <Plus className="h-4 w-4 mr-1" /> Nuevo cierre
        </Button>
      </div>

      {deals.length === 0 ? (
        <EmptyState
          icon={Handshake}
          title="Sin cierres"
          description="Registra el primer cierre de venta o alquiler."
          actionLabel="Nuevo cierre"
          onAction={() => setFormOpen(true)}
        />
      ) : (
        <div className="rounded-lg border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Propiedad</TableHead>
                <TableHead>Lead</TableHead>
                <TableHead>Operación</TableHead>
                <TableHead>Precio de cierre</TableHead>
                <TableHead>Comisión</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {deals.map((d) => (
                <TableRow key={d.id}>
                  <TableCell>{formatDate(d.closedAt)}</TableCell>
                  <TableCell className="font-medium">{d.propertyTitle || "-"}</TableCell>
                  <TableCell>{d.leadName || "-"}</TableCell>
                  <TableCell>
                    <StatusBadge size="sm" {...OPERATION_TYPE_CONFIG[d.operationType]} />
                  </TableCell>
                  <TableCell>{formatCurrency(d.closingPriceCents)}</TableCell>
                  <TableCell className="font-medium text-primary">
                    {formatCurrency(d.commissionAmountCents)} ({d.commissionPercent}%)
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <DealForm open={formOpen} onOpenChange={setFormOpen} />
    </div>
  );
}
