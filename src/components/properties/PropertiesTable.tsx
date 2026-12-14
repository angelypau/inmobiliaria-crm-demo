"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { EmptyState } from "@/components/shared/EmptyState";
import { PropertyForm } from "./PropertyForm";
import { formatCurrency, OPERATION_TYPE_CONFIG, PROPERTY_STATUS_CONFIG, PROPERTY_TYPE_LABELS } from "@/lib/constants";
import type { Property } from "@/types";

interface PropertyRow extends Property {
  ownerName?: string | null;
}

export function PropertiesTable({ properties }: { properties: PropertyRow[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);

  const filtered = properties.filter((p) =>
    `${p.title} ${p.city} ${p.address}`.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Input
          placeholder="Buscar por título, ciudad o dirección..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="max-w-sm"
        />
        <div className="flex-1" />
        <Button onClick={() => setFormOpen(true)} className="cursor-pointer">
          <Plus className="h-4 w-4 mr-1" /> Nueva propiedad
        </Button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="Sin propiedades"
          description="Añade la primera propiedad de la cartera."
          actionLabel="Nueva propiedad"
          onAction={() => setFormOpen(true)}
        />
      ) : (
        <div className="rounded-lg border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Título</TableHead>
                <TableHead>Operación</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Ciudad</TableHead>
                <TableHead>Precio</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Propietario</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((p) => (
                <TableRow
                  key={p.id}
                  className="cursor-pointer"
                  onClick={() => router.push(`/propiedades/${p.id}`)}
                >
                  <TableCell className="font-medium">{p.title}</TableCell>
                  <TableCell>
                    <StatusBadge size="sm" {...OPERATION_TYPE_CONFIG[p.operationType]} />
                  </TableCell>
                  <TableCell>{PROPERTY_TYPE_LABELS[p.propertyType]}</TableCell>
                  <TableCell>{p.city}</TableCell>
                  <TableCell>{formatCurrency(p.priceCents)}</TableCell>
                  <TableCell>
                    <StatusBadge size="sm" {...PROPERTY_STATUS_CONFIG[p.status]} />
                  </TableCell>
                  <TableCell>{p.ownerName || "-"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <PropertyForm open={formOpen} onOpenChange={setFormOpen} />
    </div>
  );
}
