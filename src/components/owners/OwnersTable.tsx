"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, UserSquare2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { EmptyState } from "@/components/shared/EmptyState";
import { OwnerForm } from "./OwnerForm";
import type { Owner } from "@/types";

interface OwnerRow extends Owner {
  propertyCount: number;
}

export function OwnersTable({ owners }: { owners: OwnerRow[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);

  const filtered = owners.filter((o) => o.fullName.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Input placeholder="Buscar propietario..." value={query} onChange={(e) => setQuery(e.target.value)} className="max-w-sm" />
        <div className="flex-1" />
        <Button onClick={() => setFormOpen(true)} className="cursor-pointer">
          <Plus className="h-4 w-4 mr-1" /> Nuevo propietario
        </Button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={UserSquare2}
          title="Sin propietarios"
          description="Añade el primer propietario para poder darle de alta propiedades."
          actionLabel="Nuevo propietario"
          onAction={() => setFormOpen(true)}
        />
      ) : (
        <div className="rounded-lg border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Teléfono</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Propiedades</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((o) => (
                <TableRow key={o.id} className="cursor-pointer" onClick={() => router.push(`/propietarios/${o.id}`)}>
                  <TableCell className="font-medium">{o.fullName}</TableCell>
                  <TableCell>{o.phone || "-"}</TableCell>
                  <TableCell>{o.email || "-"}</TableCell>
                  <TableCell>{o.propertyCount}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <OwnerForm open={formOpen} onOpenChange={setFormOpen} />
    </div>
  );
}
