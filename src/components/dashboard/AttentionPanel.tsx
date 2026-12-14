import { Card } from "@/components/ui/card";
import { CalendarClock, AlertTriangle } from "lucide-react";
import { formatDate, formatTime } from "@/lib/constants";
import type { AttentionItems } from "@/lib/dashboard-queries";

export function AttentionPanel({ data }: { data: AttentionItems }) {
  return (
    <Card className="p-4 space-y-3">
      <p className="text-sm font-medium">Qué necesita atención hoy</p>

      {data.nextVisit ? (
        <div className="flex items-start gap-3 text-sm">
          <CalendarClock className="h-4 w-4 text-primary shrink-0 mt-0.5" />
          <p>
            Próxima visita: <span className="font-medium">{data.nextVisit.leadName}</span> en{" "}
            <span className="font-medium">{data.nextVisit.propertyTitle}</span> —{" "}
            {formatDate(data.nextVisit.scheduledAt)} {formatTime(data.nextVisit.scheduledAt)}
          </p>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Sin visitas próximas agendadas.</p>
      )}

      <p className="text-sm text-muted-foreground">{data.visitsRemainingToday} visitas pendientes hoy.</p>

      {data.leadsWithoutContactOver14Days > 0 && (
        <div className="flex items-start gap-3 text-sm">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <p>
            <span className="font-medium">{data.leadsWithoutContactOver14Days}</span> leads activos sin contacto hace más de 14 días.
          </p>
        </div>
      )}
    </Card>
  );
}
