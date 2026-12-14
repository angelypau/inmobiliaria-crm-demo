import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { owners } from "@/db/schema";
import { desc, like, or } from "drizzle-orm";
import { z } from "zod";

const createOwnerSchema = z.object({
  fullName: z.string().trim().min(1, "El nombre es obligatorio"),
  phone: z.string().trim().optional().nullable(),
  email: z.string().trim().email("Email inválido").optional().nullable().or(z.literal("")),
  taxId: z.string().trim().optional().nullable(),
  notes: z.string().trim().optional().nullable(),
});

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim();

  const rows = q
    ? await db
        .select()
        .from(owners)
        .where(or(like(owners.fullName, `%${q}%`), like(owners.phone, `%${q}%`), like(owners.email, `%${q}%`)))
        .orderBy(desc(owners.createdAt))
        .all()
    : await db.select().from(owners).orderBy(desc(owners.createdAt)).all();

  return NextResponse.json(rows);
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = createOwnerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const now = new Date();
  const created = await db
    .insert(owners)
    .values({
      fullName: parsed.data.fullName,
      phone: parsed.data.phone || null,
      email: parsed.data.email || null,
      taxId: parsed.data.taxId || null,
      notes: parsed.data.notes || null,
      createdAt: now,
      updatedAt: now,
    })
    .returning()
    .get();

  return NextResponse.json(created, { status: 201 });
}
