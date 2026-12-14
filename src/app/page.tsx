import {
  getDashboardSummary,
  getCommissionByMonth,
  getLeadsByStage,
  getAttentionItems,
} from "@/lib/dashboard-queries";
import { AttentionPanel } from "@/components/dashboard/AttentionPanel";
import { KPICards } from "@/components/dashboard/KPICards";
import { CommissionChart } from "@/components/dashboard/CommissionChart";
import { LeadsByStageChart } from "@/components/dashboard/LeadsByStageChart";
import { readSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 13) return "Buenos días";
  if (hour < 20) return "Buenas tardes";
  return "Buenas noches";
}

export default async function DashboardPage() {
  const [summary, commissionByMonth, leadsByStage, attention, { agencyName }] = await Promise.all([
    getDashboardSummary(),
    getCommissionByMonth(6),
    getLeadsByStage(),
    getAttentionItems(),
    readSettings(),
  ]);

  const today = new Intl.DateTimeFormat("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">{greeting()}</h1>
        <p className="text-muted-foreground capitalize">{today} · {agencyName}</p>
      </div>

      <AttentionPanel data={attention} />

      <KPICards summary={summary} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CommissionChart data={commissionByMonth} />
        <LeadsByStageChart data={leadsByStage} />
      </div>
    </div>
  );
}
