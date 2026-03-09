import React, { useMemo } from "react";
import type { MarketContextLatest } from "@/lib/api";

function formatCompactNumber(value: number) {
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${(value / 1_000).toFixed(2)}K`;
  return value.toLocaleString("en-IN");
}

function formatSignedPoints(value: number) {
  const rounded = Math.round(value);
  return `${rounded > 0 ? "+" : ""}${rounded}`;
}

export default function PivotStrikeCard({
  data,
}: {
  data: MarketContextLatest | null;
}) {
  const pivotStrike = data?.max_combined_oi_strike ?? null;
  const combinedOi = data?.max_combined_oi ?? null;

  const distanceFromSpot = useMemo(() => {
    if (pivotStrike === null || pivotStrike === undefined) return null;
    if (data?.spot_price === undefined || data?.spot_price === null)
      return null;
    return data.spot_price - pivotStrike;
  }, [data?.spot_price, pivotStrike]);

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4">
      <div className="text-xs uppercase tracking-wide text-zinc-500">
        Pivot Strike (Combined OI)
      </div>

      {pivotStrike === null || combinedOi === null ? (
        <div className="mt-3 text-sm text-zinc-500">
          No pivot data available
        </div>
      ) : (
        <div className="mt-3">
          <div className="text-3xl font-semibold text-zinc-900">
            {pivotStrike.toLocaleString("en-IN")}
          </div>
          <div className="mt-1 text-sm text-zinc-700">
            Combined OI: {formatCompactNumber(combinedOi)}
          </div>
          {distanceFromSpot !== null ? (
            <div className="mt-1 text-xs text-zinc-500">
              Distance from spot: {formatSignedPoints(distanceFromSpot)} pts
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
