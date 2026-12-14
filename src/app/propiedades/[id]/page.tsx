import { db } from "@/db";
import { properties, owners, agents, ownerAgreements, visits, leads, deals } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PropertyStatusSelect } from "@/components/properties/PropertyStatusSelect";
import {
  formatCurrency,
  formatDate,
  OPERATION_TYPE_CONFIG,
  PROPERTY_TYPE_LABELS,
  VISIT_STATUS_CONFIG,
} from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function PropertyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const property = await db.select().from(properties).where(eq(properties.id, id)).get();
  if (!property) notFound();

  const owner = await db.select().from(owners).where(eq(owners.id, property.ownerId)).get();
  const agent = property.agentId ? await db.select().from(agents).where(eq(agents.id, property.agentId)).get() : null;
  const agreement = await db
    .select()
    .from(ownerAgreements)
    .where(eq(ownerAgreements.propertyId, id))
    .orderBy(desc(ownerAgreements.createdAt))
    .get();
  const propertyVisits = await db
    .select({
      id: visits.id,
      scheduledAt: visits.scheduledAt,
      status: visits.status,
      leadName: leads.fullName,
    })
    .from(visits)
    .leftJoin(leads, eq(visits.leadId, leads.id))
    .where(eq(visits.propertyId, id))
    .orderBy(desc(visits.scheduledAt))
    .all();
  const deal = await db.select().from(deals).where(eq(deals.propertyId, id)).get();

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <StatusBadge {...OPERATION_TYPE_CONFIG[property.operationType]} size="sm" />
            <span className="text-sm text-muted-foreground">{PROPERTY_TYPE_LABELS[property.propertyType]}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{property.title}</h1>
          <p className="text-muted-foreground">
            {property.address}, {property.city}
            {property.neighborhood ? ` · ${property.neighborhood}` : ""}
          </p>
        </div>
        <PropertyStatusSelect propertyId={property.id} currentStatus={property.status} />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Precio</p>
          <p className="text-lg font-semibold">{formatCurrency(property.priceCents)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Superficie</p>
          <p className="text-lg font-semibold">{property.sizeM2} m²</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Habitaciones</p>
          <p className="text-lg font-semibold">{property.rooms}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Baños</p>
          <p className="text-lg font-semibold">{property.bathrooms}</p>
        </Card>
      </div>

      {property.description && (
        <Card className="p-4">
          <p className="text-sm font-medium mb-1">Descripción</p>
          <p className="text-sm text-muted-foreground whitespace-pre-line">{property.description}</p>
        </Card>
      )}

      <Card className="p-4 space-y-2">
        <p className="text-sm font-medium">Propietario</p>
        <p className="text-sm">{owner?.fullName ?? "-"}</p>
        <p className="text-sm text-muted-foreground">
          {owner?.phone || ""} {owner?.email ? `· ${owner.email}` : ""}
        </p>
        {agreement && (
          <p className="text-sm text-muted-foreground pt-2 border-t">
            Comisión pactada: <span className="font-medium text-foreground">{agreement.commissionPercent}%</span>
            {agreement.exclusive ? " · Exclusiva" : ""} · Acuerdo {agreement.status}
          </p>
        )}
        {agent && <p className="text-sm text-muted-foreground">Agente asignado: {agent.fullName}</p>}
      </Card>

      {deal && (
        <Card className="p-4 space-y-1 border-primary/30 bg-primary/5">
          <p className="text-sm font-medium">Cierre registrado</p>
          <p className="text-sm text-muted-foreground">
            {formatCurrency(deal.closingPriceCents)} · comisión {formatCurrency(deal.commissionAmountCents)} ({deal.commissionPercent}%) · {formatDate(deal.closedAt)}
          </p>
        </Card>
      )}

      <Card className="p-4">
        <p className="text-sm font-medium mb-3">Visitas</p>
        {propertyVisits.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin visitas registradas todavía.</p>
        ) : (
          <div className="space-y-2">
            {propertyVisits.map((v) => (
              <div key={v.id} className="flex items-center justify-between text-sm">
                <span>{v.leadName} — {formatDate(v.scheduledAt)}</span>
                <StatusBadge size="sm" {...VISIT_STATUS_CONFIG[v.status]} />
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
