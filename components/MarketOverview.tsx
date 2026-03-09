import React from "react";
import type { MarketContextLatest } from "@/lib/api";

function formatNumber(value: number | undefined) {
  if (value === undefined || Number.isNaN(value)) return "-";
  return value.toLocaleString("en-IN");
}

function formatTimestamp(value: string | undefined) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString();
}

function MetricCard({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4">
      <div className="text-xs uppercase tracking-wide text-zinc-500">
        {label}
      </div>
      <div className="mt-2 text-2xl font-semibold text-zinc-900">{value}</div>
    </div>
  );
}

export default function MarketOverview({
  data,
}: {
  data: MarketContextLatest | null;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <div className="text-sm font-medium text-zinc-900">Market Overview</div>
        <div className="text-xs text-zinc-500">
          {data?.timestamp ? `As of ${formatTimestamp(data.timestamp)}` : ""}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard label="Spot Price" value={formatNumber(data?.spot_price)} />
        <MetricCard label="ATM Strike" value={formatNumber(data?.atm_strike)} />
        <MetricCard
          label="PCR"
          value={data?.pcr !== undefined ? data.pcr.toFixed(3) : "-"}
        />
      </div>
    </div>
  );
}
