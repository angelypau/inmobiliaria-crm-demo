"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { PROPERTY_TYPE_LABELS } from "@/lib/constants";

const propertyFormSchema = z.object({
  ownerId: z.string().min(1, "Selecciona un propietario"),
  title: z.string().trim().min(1, "El título es obligatorio"),
  operationType: z.enum(["venta", "alquiler"]),
  propertyType: z.enum(["piso", "atico", "chalet", "duplex", "estudio", "local", "oficina", "terreno"]),
  address: z.string().trim().min(1, "La dirección es obligatoria"),
  city: z.string().trim().min(1, "La ciudad es obligatoria"),
  neighborhood: z.string().trim().optional(),
  sizeM2: z.coerce.number().int().min(0),
  rooms: z.coerce.number().int().min(0),
  bathrooms: z.coerce.number().int().min(0),
  priceCents: z.coerce.number().int().min(1, "El precio es obligatorio"),
  description: z.string().trim().optional(),
  commissionPercent: z.coerce.number().int().min(0).max(100),
  exclusive: z.boolean(),
});
type PropertyFormValues = z.infer<typeof propertyFormSchema>;

interface OwnerOption {
  id: string;
  fullName: string;
}

interface PropertyFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PropertyForm({ open, onOpenChange }: PropertyFormProps) {
  const router = useRouter();
  const [owners, setOwners] = useState<OwnerOption[]>([]);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof propertyFormSchema>, unknown, PropertyFormValues>({
    resolver: zodResolver(propertyFormSchema),
    defaultValues: {
      operationType: "venta",
      propertyType: "piso",
      sizeM2: 0,
      rooms: 0,
      bathrooms: 0,
      commissionPercent: 3,
      exclusive: false,
    },
  });

  useEffect(() => {
    if (open) {
      fetch("/api/owners")
        .then((r) => r.json())
        .then((data) => setOwners(data.map((o: OwnerOption) => ({ id: o.id, fullName: o.fullName }))))
        .catch(() => setOwners([]));
      reset({
        operationType: "venta",
        propertyType: "piso",
        sizeM2: 0,
        rooms: 0,
        bathrooms: 0,
        commissionPercent: 3,
        exclusive: false,
      });
    }
  }, [open, reset]);

  const priceCents = Number(watch("priceCents")) || 0;
  const commissionPercent = Number(watch("commissionPercent")) || 0;
  const estimatedCommission =
    priceCents && commissionPercent ? Math.round((priceCents * commissionPercent) / 100) : 0;

  async function onSubmit(data: PropertyFormValues) {
    const res = await fetch("/api/properties", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({ error: "Error inesperado" }));
      toast.error(body.error || "No se pudo crear la propiedad");
      return;
    }

    toast.success("Propiedad creada correctamente");
    onOpenChange(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nueva propiedad</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label>Propietario</Label>
            <Select value={watch("ownerId")} onValueChange={(val) => setValue("ownerId", val ?? "")}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Seleccionar propietario..." />
              </SelectTrigger>
              <SelectContent>
                {owners.map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.fullName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.ownerId && <p className="text-sm text-destructive">{errors.ownerId.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="title">Título</Label>
            <Input id="title" placeholder="Piso luminoso en el Eixample" {...register("title")} />
            {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Operación</Label>
              <Select value={watch("operationType")} onValueChange={(val) => setValue("operationType", val as "venta" | "alquiler")}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="venta">Venta</SelectItem>
                  <SelectItem value="alquiler">Alquiler</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Tipo de inmueble</Label>
              <Select
                value={watch("propertyType")}
                onValueChange={(val) => setValue("propertyType", val as PropertyFormValues["propertyType"])}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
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
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">Dirección</Label>
            <Input id="address" {...register("address")} />
            {errors.address && <p className="text-sm text-destructive">{errors.address.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="city">Ciudad</Label>
              <Input id="city" {...register("city")} />
              {errors.city && <p className="text-sm text-destructive">{errors.city.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="neighborhood">Barrio (opcional)</Label>
              <Input id="neighborhood" {...register("neighborhood")} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-2">
              <Label htmlFor="sizeM2">m²</Label>
              <Input id="sizeM2" type="number" {...register("sizeM2")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rooms">Habitaciones</Label>
              <Input id="rooms" type="number" {...register("rooms")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="bathrooms">Baños</Label>
              <Input id="bathrooms" type="number" {...register("bathrooms")} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="priceCentsEur">Precio (€)</Label>
            <Input
              id="priceCentsEur"
              type="number"
              onChange={(e) => setValue("priceCents", Math.round(Number(e.target.value) * 100))}
            />
            {errors.priceCents && <p className="text-sm text-destructive">{errors.priceCents.message}</p>}
          </div>

          <div className="rounded-lg border bg-muted/50 p-4 space-y-3">
            <p className="text-sm font-medium">Acuerdo con el propietario</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="commissionPercent">Comisión pactada (%)</Label>
                <Input id="commissionPercent" type="number" {...register("commissionPercent")} />
              </div>
              <div className="space-y-2">
                <Label>Exclusividad</Label>
                <Select
                  value={watch("exclusive") ? "si" : "no"}
                  onValueChange={(val) => setValue("exclusive", val === "si")}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="no">No exclusiva</SelectItem>
                    <SelectItem value="si">Exclusiva</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {estimatedCommission > 0 && (
              <p className="text-sm text-muted-foreground">
                Comisión estimada al precio actual: <span className="font-semibold text-foreground">{(estimatedCommission / 100).toLocaleString("es-ES", { style: "currency", currency: "EUR" })}</span>
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descripción (opcional)</Label>
            <Textarea id="description" rows={3} {...register("description")} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" className="cursor-pointer" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting} className="cursor-pointer">
              {isSubmitting ? "Creando..." : "Crear propiedad"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
