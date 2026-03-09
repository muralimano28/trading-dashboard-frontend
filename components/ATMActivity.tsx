import React from "react";
import type { MarketContextLatest } from "@/lib/api";

function formatNumber(value: number | undefined) {
  if (value === undefined || Number.isNaN(value)) return "-";
  return value.toLocaleString("en-IN");
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-3">
      <div className="text-xs uppercase tracking-wide text-zinc-500">
        {label}
      </div>
      <div className="mt-1 text-lg font-semibold text-zinc-900">{value}</div>
    </div>
  );
}

export default function ATMActivity({
  data,
}: {
  data: MarketContextLatest | null;
}) {
  const atmTotalVolume =
    data?.atm_volume_total ??
    (data?.atm_call_volume ?? 0) + (data?.atm_put_volume ?? 0);

  const oiRatio =
    data?.atm_put_oi !== undefined &&
    data?.atm_call_oi !== undefined &&
    data.atm_call_oi !== 0
      ? data.atm_put_oi / data.atm_call_oi
      : undefined;

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <Stat label="ATM Call OI" value={formatNumber(data?.atm_call_oi)} />
      <Stat label="ATM Put OI" value={formatNumber(data?.atm_put_oi)} />
      <Stat
        label="ATM OI Ratio (Put/Call)"
        value={oiRatio !== undefined ? oiRatio.toFixed(3) : "-"}
      />
      <Stat
        label="ATM Call Volume"
        value={formatNumber(data?.atm_call_volume)}
      />
      <Stat label="ATM Put Volume" value={formatNumber(data?.atm_put_volume)} />
      <Stat label="ATM Total Volume" value={formatNumber(atmTotalVolume)} />
    </div>
  );
}
