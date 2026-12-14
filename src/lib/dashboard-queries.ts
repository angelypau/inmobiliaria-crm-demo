import { db } from "@/db";
import { sql } from "drizzle-orm";
import type { DashboardSummary } from "@/types";

const toEpoch = (d: Date) => Math.floor(d.getTime() / 1000);

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  weekStart.setHours(0, 0, 0, 0);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const totalProperties = (await db.get<{ n: number }>(sql`SELECT COUNT(*) as n FROM properties`))!.n;
  const availableProperties = (await db.get<{ n: number }>(
    sql`SELECT COUNT(*) as n FROM properties WHERE status = 'disponible'`
  ))!.n;
  const totalLeads = (await db.get<{ n: number }>(sql`SELECT COUNT(*) as n FROM leads`))!.n;
  const hotLeads = (await db.get<{ n: number }>(
    sql`SELECT COUNT(*) as n FROM leads WHERE temperature = 'caliente'`
  ))!.n;

  const visitsThisWeek = (await db.get<{ n: number }>(
    sql`SELECT COUNT(*) as n FROM visits WHERE scheduled_at >= ${toEpoch(weekStart)} AND scheduled_at < ${toEpoch(weekEnd)} AND status != 'cancelada'`
  ))!.n;

  const commissionThisMonth = await db.get<{ total: number | null }>(
    sql`SELECT SUM(commission_amount_cents) as total FROM deals WHERE closed_at >= ${toEpoch(monthStart)} AND closed_at < ${toEpoch(monthEnd)}`
  );

  const stageAgg = await db.all<{ stageName: string; isWon: number; count: number }>(sql`
    SELECT ps.name as stageName, ps.is_won as isWon, COUNT(l.id) as count
    FROM pipeline_stages ps
    LEFT JOIN leads l ON l.stage_id = ps.id
    GROUP BY ps.id
  `);
  const wonCount = stageAgg.filter((s) => s.isWon).reduce((sum, s) => sum + s.count, 0);
  const conversionRate = totalLeads > 0 ? Math.round((wonCount / totalLeads) * 100) : 0;

  return {
    totalProperties,
    availableProperties,
    totalLeads,
    hotLeads,
    visitsThisWeek,
    commissionThisMonthCents: commissionThisMonth?.total ?? 0,
    conversionRate,
  };
}

export async function getCommissionByMonth(months: number): Promise<Array<{ month: string; commissionCents: number }>> {
  const now = new Date();
  const rangeStart = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1);
  const rangeEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  // Una sola query para todo el rango y agregación por mes local en memoria.
  // Antes había una query por mes (12 viajes de red contra Turso por carga
  // del dashboard).
  const rows = await db.all<{ closedAt: number; amount: number }>(sql`
    SELECT closed_at as closedAt, commission_amount_cents as amount
    FROM deals
    WHERE closed_at >= ${toEpoch(rangeStart)} AND closed_at < ${toEpoch(rangeEnd)}
  `);

  const totalsByMonth = new Map<string, number>();
  for (const row of rows) {
    const closed = new Date(row.closedAt * 1000);
    const label = `${closed.getFullYear()}-${String(closed.getMonth() + 1).padStart(2, "0")}`;
    totalsByMonth.set(label, (totalsByMonth.get(label) ?? 0) + row.amount);
  }

  const result: Array<{ month: string; commissionCents: number }> = [];
  for (let i = months - 1; i >= 0; i--) {
    const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const label = `${monthStart.getFullYear()}-${String(monthStart.getMonth() + 1).padStart(2, "0")}`;
    result.push({ month: label, commissionCents: totalsByMonth.get(label) ?? 0 });
  }

  return result;
}

export async function getPropertiesByStatus(): Promise<Array<{ status: string; count: number }>> {
  return db.all<{ status: string; count: number }>(sql`
    SELECT status, COUNT(*) as count FROM properties GROUP BY status
  `);
}

export async function getLeadsByStage(): Promise<Array<{ stageName: string; color: string; count: number }>> {
  return db.all<{ stageName: string; color: string; count: number }>(sql`
    SELECT ps.name as stageName, ps.color as color, COUNT(l.id) as count
    FROM pipeline_stages ps
    LEFT JOIN leads l ON l.stage_id = ps.id
    GROUP BY ps.id
    ORDER BY ps."order" ASC
  `);
}

export interface AttentionItems {
  nextVisit: {
    leadName: string;
    propertyTitle: string;
    scheduledAt: number;
  } | null;
  visitsRemainingToday: number;
  leadsWithoutContactOver14Days: number;
}

export async function getAttentionItems(): Promise<AttentionItems> {
  const now = Math.floor(Date.now() / 1000);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(todayStart);
  todayEnd.setDate(todayEnd.getDate() + 1);
  const fourteenDaysAgo = now - 14 * 86400;

  // Las 3 consultas son independientes: van en paralelo (contra BD remota,
  // cada query en secuencia suma un viaje de red).
  const [nextVisit, visitsRow, leadsRow] = await Promise.all([
    db.get<{ leadName: string; propertyTitle: string; scheduledAt: number }>(sql`
      SELECT l.full_name as leadName, p.title as propertyTitle, v.scheduled_at as scheduledAt
      FROM visits v
      JOIN leads l ON l.id = v.lead_id
      JOIN properties p ON p.id = v.property_id
      WHERE v.status = 'agendada' AND v.scheduled_at >= ${now}
      ORDER BY v.scheduled_at ASC
      LIMIT 1
    `),
    db.get<{ n: number }>(sql`
      SELECT COUNT(*) as n FROM visits
      WHERE status = 'agendada' AND scheduled_at >= ${now} AND scheduled_at < ${toEpoch(todayEnd)}
    `),
    db.get<{ n: number }>(sql`
      SELECT COUNT(*) as n FROM leads
      WHERE (last_contact_at IS NULL OR last_contact_at < ${fourteenDaysAgo})
        AND stage_id NOT IN (SELECT id FROM pipeline_stages WHERE is_won = 1 OR is_lost = 1)
    `),
  ]);

  return {
    nextVisit: nextVisit ?? null,
    visitsRemainingToday: visitsRow!.n,
    leadsWithoutContactOver14Days: leadsRow!.n,
  };
}
