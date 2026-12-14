import { db } from "@/db";
import { leads, leadEvents, visits, properties, pipelineStages } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { LeadEventsPanel } from "@/components/leads/LeadEventsPanel";
import { LeadMatches } from "@/components/leads/LeadMatches";
import { formatCurrency, formatDate, LEAD_TEMPERATURE_CONFIG, VISIT_STATUS_CONFIG } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const lead = await db.select().from(leads).where(eq(leads.id, id)).get();
  if (!lead) notFound();

  const stage = await db.select().from(pipelineStages).where(eq(pipelineStages.id, lead.stageId)).get();
  const events = await db.select().from(leadEvents).where(eq(leadEvents.leadId, id)).orderBy(desc(leadEvents.createdAt)).all();
  const leadVisits = await db
    .select({ id: visits.id, scheduledAt: visits.scheduledAt, status: visits.status, propertyTitle: properties.title })
    .from(visits)
    .leftJoin(properties, eq(visits.propertyId, properties.id))
    .where(eq(visits.leadId, id))
    .orderBy(desc(visits.scheduledAt))
    .all();

  const budgetLabel =
    lead.budgetMinCents != null && lead.budgetMaxCents != null
      ? `${formatCurrency(lead.budgetMinCents)} - ${formatCurrency(lead.budgetMaxCents)}`
      : "Sin especificar";

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <StatusBadge {...LEAD_TEMPERATURE_CONFIG[lead.temperature]} size="sm" />
            <span className="text-sm text-muted-foreground">{stage?.name}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{lead.fullName}</h1>
          <p className="text-muted-foreground">
            {lead.phone || ""} {lead.email ? `· ${lead.email}` : ""}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">Score</p>
          <p className="text-2xl font-semibold">{lead.score}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Operación</p>
          <p className="text-sm font-semibold capitalize">{lead.operationType}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Presupuesto</p>
          <p className="text-sm font-semibold">{budgetLabel}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Zona de interés</p>
          <p className="text-sm font-semibold">{lead.zoneInterest || "-"}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Origen</p>
          <p className="text-sm font-semibold capitalize">{lead.source}</p>
        </Card>
      </div>

      <LeadMatches leadId={id} />

      <Card className="p-4">
        <p className="text-sm font-medium mb-3">Visitas</p>
        {leadVisits.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin visitas agendadas todavía.</p>
        ) : (
          <div className="space-y-2">
            {leadVisits.map((v) => (
              <div key={v.id} className="flex items-center justify-between text-sm">
                <span>{v.propertyTitle} — {formatDate(v.scheduledAt)}</span>
                <StatusBadge size="sm" {...VISIT_STATUS_CONFIG[v.status]} />
              </div>
            ))}
          </div>
        )}
      </Card>

      <LeadEventsPanel leadId={id} events={events} />
    </div>
  );
}
