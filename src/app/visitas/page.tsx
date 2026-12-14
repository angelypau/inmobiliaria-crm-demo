import { db } from "@/db";
import { visits, leads, properties } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { VisitsTable } from "@/components/visits/VisitsTable";

export const dynamic = "force-dynamic";

export default async function VisitsPage() {
  const rows = await db
    .select({
      id: visits.id,
      scheduledAt: visits.scheduledAt,
      status: visits.status,
      leadName: leads.fullName,
      propertyTitle: properties.title,
    })
    .from(visits)
    .leftJoin(leads, eq(visits.leadId, leads.id))
    .leftJoin(properties, eq(visits.propertyId, properties.id))
    .orderBy(desc(visits.scheduledAt))
    .all();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Visitas</h1>
      </div>
      <VisitsTable visits={rows} />
    </div>
  );
}
