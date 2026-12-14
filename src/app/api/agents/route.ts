import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { agents } from "@/db/schema";
import { asc } from "drizzle-orm";
import { z } from "zod";

const createAgentSchema = z.object({
  fullName: z.string().trim().min(1, "El nombre es obligatorio"),
  email: z.string().trim().email("Email inválido").optional().nullable().or(z.literal("")),
  phone: z.string().trim().optional().nullable(),
  role: z.enum(["admin", "agent"]).default("agent"),
  color: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Color inválido").default("#0f766e"),
});

export async function GET() {
  const rows = await db.select().from(agents).orderBy(asc(agents.fullName)).all();
  return NextResponse.json(rows);
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = createAgentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const created = await db
    .insert(agents)
    .values({
      fullName: parsed.data.fullName,
      email: parsed.data.email || null,
      phone: parsed.data.phone || null,
      role: parsed.data.role,
      color: parsed.data.color,
      createdAt: new Date(),
    })
    .returning()
    .get();

  return NextResponse.json(created, { status: 201 });
}
