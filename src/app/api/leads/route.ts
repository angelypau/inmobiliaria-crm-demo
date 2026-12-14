import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { leads, pipelineStages } from "@/db/schema";
import { desc, like, or, asc } from "drizzle-orm";
import { z } from "zod";
import { calculateLeadScore, suggestTemperature } from "@/lib/lead-scoring";

const createLeadSchema = z.object({
  fullName: z.string().trim().min(1, "El nombre es obligatorio"),
  phone: z.string().trim().optional().nullable(),
  email: z.string().trim().email("Email inválido").optional().nullable().or(z.literal("")),
  operationType: z.enum(["venta", "alquiler"]),
  budgetMinCents: z.number().int().min(0).optional().nullable(),
  budgetMaxCents: z.number().int().min(0).optional().nullable(),
  propertyTypeInterest: z
    .enum(["piso", "atico", "chalet", "duplex", "estudio", "local", "oficina", "terreno"])
    .optional()
    .nullable(),
  zoneInterest: z.string().trim().optional().nullable(),
  source: z.string().trim().default("web"),
  agentId: z.string().optional().nullable(),
  notes: z.string().trim().optional().nullable(),
});

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim();

  const rows = q
    ? await db
        .select()
        .from(leads)
        .where(or(like(leads.fullName, `%${q}%`), like(leads.phone, `%${q}%`), like(leads.email, `%${q}%`)))
        .orderBy(desc(leads.createdAt))
        .all()
    : await db.select().from(leads).orderBy(desc(leads.createdAt)).all();

  return NextResponse.json(rows);
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = createLeadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const firstStage = await db.select().from(pipelineStages).orderBy(asc(pipelineStages.order)).get();
  if (!firstStage) {
    return NextResponse.json({ error: "No hay etapas de pipeline configuradas" }, { status: 500 });
  }

  const score = calculateLeadScore({
    hasPhone: !!parsed.data.phone,
    hasEmail: !!parsed.data.email,
    hasBudget: parsed.data.budgetMinCents != null || parsed.data.budgetMaxCents != null,
    eventCount: 0,
    daysSinceLastContact: null,
  });

  const now = new Date();
  const created = await db
    .insert(leads)
    .values({
      fullName: parsed.data.fullName,
      phone: parsed.data.phone || null,
      email: parsed.data.email || null,
      operationType: parsed.data.operationType,
      budgetMinCents: parsed.data.budgetMinCents ?? null,
      budgetMaxCents: parsed.data.budgetMaxCents ?? null,
      propertyTypeInterest: parsed.data.propertyTypeInterest ?? null,
      zoneInterest: parsed.data.zoneInterest || null,
      source: parsed.data.source,
      stageId: firstStage.id,
      agentId: parsed.data.agentId || null,
      score,
      temperature: suggestTemperature(score),
      notes: parsed.data.notes || null,
      createdAt: now,
      updatedAt: now,
    })
    .returning()
    .get();

  return NextResponse.json(created, { status: 201 });
}
