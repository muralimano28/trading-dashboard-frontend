"use client";

import React, { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";

type DealerPressure =
  | "stabilizing_bullish"
  | "stabilizing_bearish"
  | "bullish_acceleration"
  | "bearish_acceleration";

type GexLatestWithRegime = {
  timestamp: string;
  dealer_pressure: DealerPressure | string;
  total_gex: number | string;
  total_dex: number | string;
};

const regimeMap: Record<string, string> = {
  stabilizing_bullish: "Stabilizing Bullish",
  stabilizing_bearish: "Stabilizing Bearish",
  bullish_acceleration: "Bullish Acceleration",
  bearish_acceleration: "Bearish Acceleration",
};

const regimeColor: Record<string, string> = {
  stabilizing_bullish: "#22c55e",
  stabilizing_bearish: "#ef4444",
  bullish_acceleration: "#3b82f6",
  bearish_acceleration: "#f97316",
};

function formatMillions(value: number) {
  if (!Number.isFinite(value)) return "-";
  return `${Math.round(value / 1e6)}M`;
}

function toNumber(value: unknown) {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value);
  return NaN;
}

export default function DealerRegimeIndicator() {
  const [data, setData] = useState<GexLatestWithRegime | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchRegime() {
      try {
        setError(null);
        const res = await api.get<GexLatestWithRegime>("/api/gex/latest");
        if (cancelled) return;
        setData(res.data);
      } catch (e) {
        if (cancelled) return;
        setError(
          e instanceof Error ? e.message : "Failed to fetch dealer regime",
        );
      }
    }

    fetchRegime();
    const intervalId = window.setInterval(fetchRegime, 30_000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, []);

  const { label, color } = useMemo(() => {
    const regime = data?.dealer_pressure;
    const key = typeof regime === "string" ? regime : "";
    return {
      label: regimeMap[key] || "Unknown",
      color: regimeColor[key] || "#888888",
    };
  }, [data?.dealer_pressure]);

  if (!data && !error) return null;

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4">
      <div
        className="rounded-lg border bg-white px-4 py-3 text-zinc-900"
        style={{ borderColor: color, borderLeftWidth: 6 }}
      >
        <div className="text-sm font-bold">
          Dealer Regime: <span style={{ color }}>{label}</span>
        </div>

        <div className="mt-1 text-xs text-zinc-600">
          DEX: {formatMillions(toNumber(data?.total_dex))} | GEX:{" "}
          {formatMillions(toNumber(data?.total_gex))}
        </div>

        {error ? (
          <div className="mt-2 text-xs text-red-600">{error}</div>
        ) : null}
      </div>
    </div>
  );
}
