"use client";

import { useEffect } from "react";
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
import { PROPERTY_TYPE_LABELS } from "@/lib/constants";

const leadFormSchema = z.object({
  fullName: z.string().trim().min(1, "El nombre es obligatorio"),
  phone: z.string().trim().optional(),
  email: z.string().trim().email("Email inválido").optional().or(z.literal("")),
  operationType: z.enum(["venta", "alquiler"]),
  budgetMinCents: z.coerce.number().int().min(0).optional(),
  budgetMaxCents: z.coerce.number().int().min(0).optional(),
  propertyTypeInterest: z.string().optional(),
  zoneInterest: z.string().trim().optional(),
  source: z.string().trim(),
});
type LeadFormValues = z.infer<typeof leadFormSchema>;

export function LeadForm({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof leadFormSchema>, unknown, LeadFormValues>({
    resolver: zodResolver(leadFormSchema),
    defaultValues: { operationType: "venta", source: "web" },
  });

  useEffect(() => {
    if (open) reset({ operationType: "venta", source: "web" });
  }, [open, reset]);

  async function onSubmit(data: LeadFormValues) {
    const payload = {
      ...data,
      budgetMinCents: data.budgetMinCents ? data.budgetMinCents * 100 : undefined,
      budgetMaxCents: data.budgetMaxCents ? data.budgetMaxCents * 100 : undefined,
      propertyTypeInterest: data.propertyTypeInterest || undefined,
    };

    const res = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({ error: "Error inesperado" }));
      toast.error(body.error || "No se pudo crear el lead");
      return;
    }
    toast.success("Lead creado correctamente");
    onOpenChange(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nuevo lead</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fullName">Nombre completo</Label>
            <Input id="fullName" {...register("fullName")} />
            {errors.fullName && <p className="text-sm text-destructive">{errors.fullName.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="phone">Teléfono</Label>
              <Input id="phone" {...register("phone")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" {...register("email")} />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Operación</Label>
            <Select value={watch("operationType")} onValueChange={(val) => setValue("operationType", val as "venta" | "alquiler")}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="venta">Compra</SelectItem>
                <SelectItem value="alquiler">Alquiler</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="budgetMinCents">Presupuesto min (€)</Label>
              <Input id="budgetMinCents" type="number" {...register("budgetMinCents")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="budgetMaxCents">Presupuesto max (€)</Label>
              <Input id="budgetMaxCents" type="number" {...register("budgetMaxCents")} />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Tipo de interés (opcional)</Label>
            <Select value={watch("propertyTypeInterest")} onValueChange={(val) => setValue("propertyTypeInterest", val ?? undefined)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Cualquiera" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(PROPERTY_TYPE_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="zoneInterest">Zona de interés (opcional)</Label>
            <Input id="zoneInterest" placeholder="Eixample, Gràcia..." {...register("zoneInterest")} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" className="cursor-pointer" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting} className="cursor-pointer">
              {isSubmitting ? "Creando..." : "Crear lead"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
