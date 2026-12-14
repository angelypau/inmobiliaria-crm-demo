"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AgencySettings } from "@/lib/settings";

export function SettingsForm({ settings }: { settings: AgencySettings }) {
  const router = useRouter();
  const [agencyName, setAgencyName] = useState(settings.agencyName);
  const [businessHours, setBusinessHours] = useState(settings.businessHours);
  const [defaultCommissionPercent, setDefaultCommissionPercent] = useState(settings.defaultCommissionPercent);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agencyName, businessHours, defaultCommissionPercent }),
      });
      if (!res.ok) {
        toast.error("No se pudieron guardar los ajustes");
        return;
      }
      toast.success("Ajustes guardados");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="p-6 max-w-lg space-y-4">
      <div className="space-y-2">
        <Label htmlFor="agencyName">Nombre de la inmobiliaria</Label>
        <Input id="agencyName" value={agencyName} onChange={(e) => setAgencyName(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="businessHours">Horario de atención</Label>
        <Input id="businessHours" value={businessHours} onChange={(e) => setBusinessHours(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="defaultCommissionPercent">Comisión por defecto (%)</Label>
        <Input
          id="defaultCommissionPercent"
          type="number"
          value={defaultCommissionPercent}
          onChange={(e) => setDefaultCommissionPercent(Number(e.target.value))}
        />
      </div>
      <Button onClick={save} disabled={saving} className="cursor-pointer">
        {saving ? "Guardando..." : "Guardar cambios"}
      </Button>
    </Card>
  );
}
