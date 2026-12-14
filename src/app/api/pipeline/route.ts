import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { pipelineStages, leads } from "@/db/schema";
import { eq, asc } from "drizzle-orm";

export async function GET() {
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

  const pipeline = stages.map((stage) => ({
    ...stage,
    leads: allLeads.filter((l) => l.stageId === stage.id),
  }));

  return NextResponse.json(pipeline);
}

export async function PUT(request: NextRequest) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  if (body.leadId && body.stageId) {
    const existing = await db.select().from(leads).where(eq(leads.id, body.leadId)).get();
    if (!existing) {
      return NextResponse.json({ error: "Lead no encontrado" }, { status: 404 });
    }

    const result = await db
      .update(leads)
      .set({ stageId: body.stageId, updatedAt: new Date() })
      .where(eq(leads.id, body.leadId))
      .returning()
      .get();

    return NextResponse.json(result);
  }

  return NextResponse.json({ error: "Request inválido" }, { status: 400 });
}
