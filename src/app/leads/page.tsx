import { db } from "@/db";
import { pipelineStages, leads } from "@/db/schema";
import { asc } from "drizzle-orm";
import { LeadsPageClient } from "@/components/leads/LeadsPageClient";

export const dynamic = "force-dynamic";

export default async function LeadsPage() {
  const stages = await db.select().from(pipelineStages).orderBy(asc(pipelineStages.order)).all();
  const allLeads = await db
    .select({
      id: leads.id,
      fullName: leads.fullName,
      temperature: leads.temperature,
      score: leads.score,
      budgetMinCents: leads.budgetMinCents,
      budgetMaxCents: leads.budgetMaxCents,
      operationType: leads.operationType,
      stageId: leads.stageId,
    })
    .from(leads)
    .all();

  const columns = stages.map((stage) => ({
    ...stage,
    leads: allLeads.filter((l) => l.stageId === stage.id),
  }));

  return <LeadsPageClient columns={columns} />;
}
