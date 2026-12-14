import { db } from "@/db";
import { owners } from "@/db/schema";
import { desc, sql } from "drizzle-orm";
import { OwnersTable } from "@/components/owners/OwnersTable";

export const dynamic = "force-dynamic";

export default async function OwnersPage() {
  const allOwners = await db.select().from(owners).orderBy(desc(owners.createdAt)).all();
  const counts = await db.all<{ ownerId: string; n: number }>(
    sql`SELECT owner_id as ownerId, COUNT(*) as n FROM properties GROUP BY owner_id`
  );
  const countMap = new Map(counts.map((c) => [c.ownerId, c.n]));

  const rows = allOwners.map((o) => ({ ...o, propertyCount: countMap.get(o.id) ?? 0 }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Propietarios</h1>
        <p className="text-muted-foreground">{rows.length} propietarios registrados</p>
      </div>

      <OwnersTable owners={rows} />
    </div>
  );
}
