import { Card } from "@/components/ui/card";
import { Building2, Flame, CalendarDays, Handshake, Percent, Users } from "lucide-react";
import { formatCurrency } from "@/lib/constants";
import type { DashboardSummary } from "@/types";

export function KPICards({ summary }: { summary: DashboardSummary }) {
  const items = [
    { icon: Building2, label: "Propiedades disponibles", value: `${summary.availableProperties} / ${summary.totalProperties}` },
    { icon: Users, label: "Leads totales", value: summary.totalLeads.toString() },
    { icon: Flame, label: "Leads calientes", value: summary.hotLeads.toString() },
    { icon: CalendarDays, label: "Visitas esta semana", value: summary.visitsThisWeek.toString() },
    { icon: Handshake, label: "Comisión del mes", value: formatCurrency(summary.commissionThisMonthCents) },
    { icon: Percent, label: "Tasa de conversión", value: `${summary.conversionRate}%` },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      {items.map((item) => (
        <Card key={item.label} className="p-4">
          <item.icon className="h-4 w-4 text-muted-foreground mb-2" />
          <p className="text-xl font-semibold tracking-tight">{item.value}</p>
          <p className="text-xs text-muted-foreground">{item.label}</p>
        </Card>
      ))}
    </div>
  );
}
