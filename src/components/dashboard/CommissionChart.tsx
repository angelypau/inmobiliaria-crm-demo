"use client";

import { Card } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from "recharts";
import { formatCurrency } from "@/lib/constants";

interface CommissionPoint {
  month: string;
  commissionCents: number;
}

export function CommissionChart({ data }: { data: CommissionPoint[] }) {
  return (
    <Card className="p-4">
      <p className="text-sm font-medium mb-4">Comisión por mes</p>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-muted" />
          <XAxis dataKey="month" tick={{ fontSize: 12 }} />
          <YAxis tickFormatter={(v) => formatCurrency(v)} tick={{ fontSize: 12 }} width={80} />
          <Tooltip formatter={(v) => formatCurrency(Number(v))} />
          <Bar dataKey="commissionCents" fill="var(--primary)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
}
