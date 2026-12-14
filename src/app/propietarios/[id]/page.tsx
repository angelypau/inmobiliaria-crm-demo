import { db } from "@/db";
import { owners, properties, ownerAgreements } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { formatCurrency, OPERATION_TYPE_CONFIG, PROPERTY_STATUS_CONFIG } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function OwnerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const owner = await db.select().from(owners).where(eq(owners.id, id)).get();
  if (!owner) notFound();

  const ownerProperties = await db
    .select({
      id: properties.id,
      title: properties.title,
      operationType: properties.operationType,
      status: properties.status,
      priceCents: properties.priceCents,
      commissionPercent: ownerAgreements.commissionPercent,
      exclusive: ownerAgreements.exclusive,
    })
    .from(properties)
    .leftJoin(ownerAgreements, eq(ownerAgreements.propertyId, properties.id))
    .where(eq(properties.ownerId, id))
    .orderBy(desc(properties.createdAt))
    .all();

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{owner.fullName}</h1>
        <p className="text-muted-foreground">
          {owner.phone || ""} {owner.email ? `· ${owner.email}` : ""}
        </p>
      </div>

      {owner.notes && (
        <Card className="p-4">
          <p className="text-sm font-medium mb-1">Notas</p>
          <p className="text-sm text-muted-foreground whitespace-pre-line">{owner.notes}</p>
        </Card>
      )}

      <Card className="p-4">
        <p className="text-sm font-medium mb-3">Propiedades ({ownerProperties.length})</p>
        {ownerProperties.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin propiedades registradas todavía.</p>
        ) : (
          <div className="space-y-3">
            {ownerProperties.map((p) => (
              <Link
                key={p.id}
                href={`/propiedades/${p.id}`}
                className="flex items-center justify-between text-sm rounded-lg border p-3 hover:bg-accent transition-colors"
              >
                <div>
                  <p className="font-medium">{p.title}</p>
                  <p className="text-muted-foreground">
                    {formatCurrency(p.priceCents)}
                    {p.commissionPercent != null ? ` · Comisión ${p.commissionPercent}%${p.exclusive ? " · Exclusiva" : ""}` : ""}
                  </p>
                </div>
                <div className="flex gap-2">
                  <StatusBadge size="sm" {...OPERATION_TYPE_CONFIG[p.operationType]} />
                  <StatusBadge size="sm" {...PROPERTY_STATUS_CONFIG[p.status]} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
