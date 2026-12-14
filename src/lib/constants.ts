import type {
  PropertyStatus,
  PropertyType,
  OperationType,
  LeadTemperature,
  VisitStatus,
  DealStatus,
} from "@/types";

export const OPERATION_TYPE_CONFIG: Record<OperationType, { label: string; color: string; bgColor: string }> = {
  venta: { label: "Venta", color: "#16a34a", bgColor: "#f0fdf4" },
  alquiler: { label: "Alquiler", color: "#2563eb", bgColor: "#eff6ff" },
};

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  piso: "Piso",
  atico: "Ático",
  chalet: "Chalet",
  duplex: "Dúplex",
  estudio: "Estudio",
  local: "Local comercial",
  oficina: "Oficina",
  terreno: "Terreno",
};

export const PROPERTY_STATUS_CONFIG: Record<PropertyStatus, { label: string; color: string; bgColor: string }> = {
  disponible: { label: "Disponible", color: "#16a34a", bgColor: "#f0fdf4" },
  reservada: { label: "Reservada", color: "#d97706", bgColor: "#fffbeb" },
  vendida: { label: "Vendida", color: "#7c3aed", bgColor: "#f5f3ff" },
  alquilada: { label: "Alquilada", color: "#2563eb", bgColor: "#eff6ff" },
  retirada: { label: "Retirada", color: "#64748b", bgColor: "#f1f5f9" },
};

export const LEAD_TEMPERATURE_CONFIG: Record<LeadTemperature, { label: string; color: string; bgColor: string }> = {
  frio: { label: "Frío", color: "#2563eb", bgColor: "#eff6ff" },
  tibio: { label: "Tibio", color: "#d97706", bgColor: "#fffbeb" },
  caliente: { label: "Caliente", color: "#dc2626", bgColor: "#fef2f2" },
};

export const VISIT_STATUS_CONFIG: Record<VisitStatus, { label: string; color: string; bgColor: string }> = {
  agendada: { label: "Agendada", color: "#2563eb", bgColor: "#eff6ff" },
  completada: { label: "Completada", color: "#16a34a", bgColor: "#f0fdf4" },
  cancelada: { label: "Cancelada", color: "#64748b", bgColor: "#f1f5f9" },
  no_show: { label: "No se presentó", color: "#dc2626", bgColor: "#fef2f2" },
};

export const DEAL_STATUS_CONFIG: Record<DealStatus, { label: string; color: string; bgColor: string }> = {
  borrador: { label: "Borrador", color: "#64748b", bgColor: "#f1f5f9" },
  cerrado: { label: "Cerrado", color: "#16a34a", bgColor: "#f0fdf4" },
};

export const AGENCY_DEFAULT_NAME = "Inmobiliaria Horizonte";

export function formatCurrency(cents: number): string {
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
}

function toDate(date: Date | number | string): Date {
  if (date instanceof Date) return date;
  if (typeof date === "string") return new Date(date);
  return new Date(date < 1e12 ? date * 1000 : date);
}

export function formatDate(date: Date | number | string | null): string {
  if (!date) return "-";
  const d = toDate(date);
  return new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatTime(date: Date | number | string | null): string {
  if (!date) return "-";
  const d = toDate(date);
  return new Intl.DateTimeFormat("es-ES", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function formatRelativeDate(date: Date | number | string): string {
  const d = toDate(date);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Hoy";
  if (diffDays === 1) return "Ayer";
  if (diffDays < 7) return `Hace ${diffDays} días`;
  if (diffDays < 30) return `Hace ${Math.floor(diffDays / 7)} semanas`;
  return formatDate(date);
}

export const AGENCY_DEFAULT_WORKING_MINUTES_PER_DAY = 8 * 60;
