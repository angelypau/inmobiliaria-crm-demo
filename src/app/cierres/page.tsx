import { db } from "@/db";
import { deals, properties, leads, owners } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { DealsTable } from "@/components/deals/DealsTable";

export const dynamic = "force-dynamic";

export default async function DealsPage() {
  const rows = await db
    .select({
      id: deals.id,
      operationType: deals.operationType,
      closingPriceCents: deals.closingPriceCents,
      commissionPercent: deals.commissionPercent,
      commissionAmountCents: deals.commissionAmountCents,
      closedAt: deals.closedAt,
      propertyTitle: properties.title,
      leadName: leads.fullName,
      ownerName: owners.fullName,
    })
    .from(deals)
    .leftJoin(properties, eq(deals.propertyId, properties.id))
    .leftJoin(leads, eq(deals.leadId, leads.id))
    .leftJoin(owners, eq(deals.ownerId, owners.id))
    .orderBy(desc(deals.closedAt))
    .all();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Cierres</h1>
      </div>
      <DealsTable deals={rows} />
    </div>
  );
}
