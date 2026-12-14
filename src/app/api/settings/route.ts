import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { crmSettings } from "@/db/schema";
import { z } from "zod";
import { readSettings } from "@/lib/settings";

type SettingKey = "agency_name" | "business_hours" | "default_commission_percent";

export async function GET() {
  return NextResponse.json(await readSettings());
}

const updateSettingsSchema = z.object({
  agencyName: z.string().trim().min(1).optional(),
  businessHours: z.string().trim().min(1).optional(),
  defaultCommissionPercent: z.number().int().min(0).max(100).optional(),
});

export async function PUT(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = updateSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const setKey = async (key: SettingKey, value: string) => {
    await db.insert(crmSettings)
      .values({ key, value })
      .onConflictDoUpdate({ target: crmSettings.key, set: { value } })
      .run();
  };

  if (parsed.data.agencyName !== undefined) await setKey("agency_name", parsed.data.agencyName);
  if (parsed.data.businessHours !== undefined) await setKey("business_hours", parsed.data.businessHours);
  if (parsed.data.defaultCommissionPercent !== undefined)
    await setKey("default_commission_percent", String(parsed.data.defaultCommissionPercent));

  return NextResponse.json(await readSettings());
}
