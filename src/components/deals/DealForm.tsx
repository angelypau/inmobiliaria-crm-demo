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
import { formatCurrency } from "@/lib/constants";
import { calculateCommission } from "@/lib/commission";

const dealFormSchema = z.object({
  propertyId: z.string().min(1, "Selecciona una propiedad"),
  leadId: z.string().min(1, "Selecciona un lead"),
  closingPriceCents: z.coerce.number().int().min(1, "El precio de cierre es obligatorio"),
  commissionPercent: z.coerce.number().int().min(0).max(100),
});
type DealFormValues = z.infer<typeof dealFormSchema>;

interface Option {
  id: string;
  label: string;
  priceCents?: number;
  agreementCommissionPercent?: number;
}

export function DealForm({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const [propertyOptions, setPropertyOptions] = useState<Option[]>([]);
  const [leadOptions, setLeadOptions] = useState<Option[]>([]);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof dealFormSchema>, unknown, DealFormValues>({
    resolver: zodResolver(dealFormSchema),
    defaultValues: { commissionPercent: 3 },
  });

  useEffect(() => {
    if (!open) return;
    reset({ commissionPercent: 3 });

    fetch("/api/properties?status=disponible")
      .then((r) => r.json())
      .then((rows) =>
        setPropertyOptions(rows.map((p: { id: string; title: string; priceCents: number }) => ({ id: p.id, label: p.title, priceCents: p.priceCents })))
      );

    fetch("/api/leads")
      .then((r) => r.json())
      .then((rows) => setLeadOptions(rows.map((l: { id: string; fullName: string }) => ({ id: l.id, label: l.fullName }))));
  }, [open, reset]);

  const propertyId = watch("propertyId");
  useEffect(() => {
    const selected = propertyOptions.find((p) => p.id === propertyId);
    if (selected?.priceCents) {
      setValue("closingPriceCents", Math.round(selected.priceCents / 100));
    }
  }, [propertyId, propertyOptions, setValue]);

  const closingPriceEur = Number(watch("closingPriceCents")) || 0;
  const commissionPercent = Number(watch("commissionPercent")) || 0;
  const commissionAmountCents = calculateCommission(Math.round(closingPriceEur * 100), commissionPercent);

  async function onSubmit(data: DealFormValues) {
    const res = await fetch("/api/deals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, closingPriceCents: Math.round(data.closingPriceCents * 100) }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({ error: "Error inesperado" }));
      toast.error(body.error || "No se pudo registrar el cierre");
      return;
    }
    toast.success("Cierre registrado correctamente");
    onOpenChange(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nuevo cierre</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
            <Label>Lead comprador/inquilino</Label>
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

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="closingPriceCents">Precio de cierre (€)</Label>
              <Input id="closingPriceCents" type="number" {...register("closingPriceCents")} />
              {errors.closingPriceCents && <p className="text-sm text-destructive">{errors.closingPriceCents.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="commissionPercent">Comisión (%)</Label>
              <Input id="commissionPercent" type="number" {...register("commissionPercent")} />
            </div>
          </div>

          <div className="rounded-lg border bg-muted/50 p-4">
            <div className="flex justify-between text-sm">
              <span>Comisión calculada</span>
              <span className="font-semibold text-lg text-primary">{formatCurrency(commissionAmountCents)}</span>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" className="cursor-pointer" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting} className="cursor-pointer">
              {isSubmitting ? "Registrando..." : "Registrar cierre"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
