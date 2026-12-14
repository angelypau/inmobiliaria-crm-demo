import { db } from "@/db";
import { crmSettings } from "@/db/schema";
import { AGENCY_DEFAULT_NAME } from "@/lib/constants";

export interface AgencySettings {
  agencyName: string;
  businessHours: string;
  defaultCommissionPercent: number;
}

export async function readSettings(): Promise<AgencySettings> {
  const rows = await db.select().from(crmSettings).all();
  const map = new Map(rows.map((r) => [r.key, r.value]));
  return {
    agencyName: map.get("agency_name") ?? AGENCY_DEFAULT_NAME,
    businessHours: map.get("business_hours") ?? "L-V 9:00-14:00 y 16:00-19:30",
    defaultCommissionPercent: Number(map.get("default_commission_percent") ?? 3),
  };
}
