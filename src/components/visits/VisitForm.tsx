"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";

const visitFormSchema = z.object({
  leadId: z.string().min(1, "Selecciona un lead"),
  propertyId: z.string().min(1, "Selecciona una propiedad"),
  agentId: z.string().optional(),
  scheduledAt: z.string().min(1, "La fecha es obligatoria"),
  durationMinutes: z.coerce.number().int().min(5),
});
type VisitFormValues = z.infer<typeof visitFormSchema>;

interface Option {
  id: string;
  label: string;
}

export function VisitForm({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const [leadOptions, setLeadOptions] = useState<Option[]>([]);
  const [propertyOptions, setPropertyOptions] = useState<Option[]>([]);
  const [agentOptions, setAgentOptions] = useState<Option[]>([]);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof visitFormSchema>, unknown, VisitFormValues>({
    resolver: zodResolver(visitFormSchema),
    defaultValues: { durationMinutes: 30 },
  });

  useEffect(() => {
    if (!open) return;
    reset({ durationMinutes: 30 });

    fetch("/api/leads")
      .then((r) => r.json())
      .then((rows) => setLeadOptions(rows.map((l: { id: string; fullName: string }) => ({ id: l.id, label: l.fullName }))));

    fetch("/api/properties?status=disponible")
      .then((r) => r.json())
      .then((rows) => setPropertyOptions(rows.map((p: { id: string; title: string }) => ({ id: p.id, label: p.title }))));

    fetch("/api/agents")
      .then((r) => r.json())
      .then((rows) => setAgentOptions(rows.map((a: { id: string; fullName: string }) => ({ id: a.id, label: a.fullName }))));
  }, [open, reset]);

  async function onSubmit(data: VisitFormValues) {
    const res = await fetch("/api/visits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, agentId: data.agentId || undefined, scheduledAt: new Date(data.scheduledAt).toISOString() }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({ error: "Error inesperado" }));
      toast.error(body.error || "No se pudo agendar la visita");
      return;
    }
    toast.success("Visita agendada correctamente");
    onOpenChange(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nueva visita</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label>Lead</Label>
            <Select value={watch("leadId")} onValueChange={(v) => setValue("leadId", v ?? "")}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Seleccionar lead..." />
              </SelectTrigger>
              <SelectContent>
                {leadOptions.map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.leadId && <p className="text-sm text-destructive">{errors.leadId.message}</p>}
          </div>

          <div className="space-y-2">
            <Label>Propiedad</Label>
            <Select value={watch("propertyId")} onValueChange={(v) => setValue("propertyId", v ?? "")}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Seleccionar propiedad disponible..." />
              </SelectTrigger>
              <SelectContent>
                {propertyOptions.map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.propertyId && <p className="text-sm text-destructive">{errors.propertyId.message}</p>}
          </div>

          <div className="space-y-2">
            <Label>Agente (opcional)</Label>
            <Select value={watch("agentId")} onValueChange={(v) => setValue("agentId", v ?? undefined)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Sin asignar" />
              </SelectTrigger>
              <SelectContent>
                {agentOptions.map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="scheduledAt">Fecha y hora</Label>
              <Input id="scheduledAt" type="datetime-local" {...register("scheduledAt")} />
              {errors.scheduledAt && <p className="text-sm text-destructive">{errors.scheduledAt.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="durationMinutes">Duración (min)</Label>
              <Input id="durationMinutes" type="number" {...register("durationMinutes")} />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" className="cursor-pointer" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting} className="cursor-pointer">
              {isSubmitting ? "Agendando..." : "Agendar visita"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
