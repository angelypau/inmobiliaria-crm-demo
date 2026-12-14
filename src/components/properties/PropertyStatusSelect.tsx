"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { PROPERTY_STATUS_CONFIG } from "@/lib/constants";
import type { PropertyStatus } from "@/types";

export function PropertyStatusSelect({
  propertyId,
  currentStatus,
}: {
  propertyId: string;
  currentStatus: PropertyStatus;
}) {
  const router = useRouter();

  async function handleChange(status: string | null) {
    if (!status) return;
    const res = await fetch(`/api/properties/${propertyId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      toast.error("No se pudo actualizar el estado");
      return;
    }
    router.refresh();
  }

  return (
    <Select value={currentStatus} onValueChange={handleChange}>
      <SelectTrigger className="w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {Object.entries(PROPERTY_STATUS_CONFIG).map(([value, config]) => (
          <SelectItem key={value} value={value}>
            {config.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
