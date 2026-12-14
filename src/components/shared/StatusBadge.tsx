"use client";

import { Badge } from "@/components/ui/badge";

interface StatusBadgeProps {
  label: string;
  color: string;
  bgColor: string;
  size?: "sm" | "md";
}

/** Badge de estado genérico: recibe label/color directamente en vez de un
 * tipo de estado fijo, para reusarse en propiedades, leads, visitas y cierres
 * (cada dominio trae su propio Record<Status, {label,color,bgColor}> desde
 * lib/constants.ts). */
export function StatusBadge({ label, color, bgColor, size = "md" }: StatusBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={size === "sm" ? "text-xs px-1.5 py-0" : ""}
      style={{
        color,
        backgroundColor: bgColor,
        borderColor: color,
      }}
    >
      {label}
    </Badge>
  );
}
