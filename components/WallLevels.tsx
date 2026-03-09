import React from "react";
import type { MarketContextLatest } from "@/lib/api";
import PivotStrikeCard from "@/components/PivotStrikeCard";

function formatNumber(value: number | undefined) {
  if (value === undefined || Number.isNaN(value)) return "-";
  return value.toLocaleString("en-IN");
}

function WallCard({
  title,
  strike,
  oi,
}: {
  title: string;
  strike: number | undefined;
  oi: number | undefined;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4">
      <div className="text-sm font-medium text-zinc-900">{title}</div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <div className="text-xs uppercase tracking-wide text-zinc-500">
            Strike
          </div>
          <div className="mt-1 text-xl font-semibold text-zinc-900">
            {formatNumber(strike)}
          </div>
        </div>
        <div>
          <div className="text-xs uppercase tracking-wide text-zinc-500">
            OI
          </div>
          <div className="mt-1 text-xl font-semibold text-zinc-900">
            {formatNumber(oi)}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function WallLevels({
  data,
}: {
  data: MarketContextLatest | null;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      <WallCard
        title="Call Wall"
        strike={data?.max_call_oi_strike}
        oi={data?.call_wall_oi}
      />
      <WallCard
        title="Put Wall"
        strike={data?.max_put_oi_strike}
        oi={data?.put_wall_oi}
      />
      <PivotStrikeCard data={data} />
    </div>
  );
}
