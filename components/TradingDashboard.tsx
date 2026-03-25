"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";

type TradingDashboardResponse = {
  price?: number | null;
  microstructure?: {
    state?: string | null;
    score?: number | null;
    imbalance_z?: number | null;
    imbalance_change_z?: number | null;
    volume_change_z?: number | null;
    price_change_z?: number | null;
    message?: string | null;
  } | null;
  structure?: {
    support?: number | null;
    resistance?: number | null;
    distance_to_support?: number | null;
    distance_to_resistance?: number | null;
    gamma_wall?: number | null;
    gamma_flip?: number | null;
    distance_to_gamma_wall?: number | null;
    distance_to_gamma_flip?: number | null;
    message?: string | null;
    dealer_pressure?: string | null;
  } | null;
  trade_readiness?: {
    score?: number | null;
    message?: string | null;
    action?: string | null;
    transition?: string | null;
    transitionStrength?: number | null;
    volumeSpike?: boolean | null;
    nearStructure?: boolean | null;
  } | null;
  recent_signals?: Array<{
    time?: string | null;
    state?: string | null;
    message?: string | null;
    imbalance_z?: number | null;
    imbalance_change_z?: number | null;
    volume_change_z?: number | null;
    price_change_z?: number | null;
  }> | null;
};

function getSignalArrow(z: number) {
  if (z == null) return "→";

  if (z >= 2) return "↑↑";
  if (z >= 1) return "↑";
  if (z <= -2) return "↓↓";
  if (z <= -1) return "↓";

  return "→";
}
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
function renderStructure(
  structure: TradingDashboardResponse["structure"],
  price: TradingDashboardResponse["price"],
  lastUpdateText: string,
) {
  if (!structure && typeof price !== "number") return null;

  const formatStrike = (value: unknown) => {
    if (typeof value !== "number") return "-";
    return Math.round(value).toLocaleString("en-IN");
  };

  const formatDistance = (value: unknown) => {
    if (typeof value !== "number") return "-";
    return value.toFixed(1);
  };

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4">
      <div className="flex items-baseline justify-between gap-3">
        <div className="text-sm font-medium text-zinc-900">
          STRUCTURAL CONTEXT
        </div>
        <div className="text-xs text-zinc-500">
          Last update: {lastUpdateText}
        </div>
      </div>

      {typeof price === "number" ? (
        <div className="mt-2">
          <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
            Nifty Futures
          </div>
          <div className="mt-1 font-mono text-2xl font-semibold text-zinc-900">
            {Math.round(price).toLocaleString("en-IN")}
          </div>
        </div>
      ) : null}

      <div className="mt-2 grid grid-cols-1 gap-1 text-sm text-zinc-700">
        <div>
          <span className="text-zinc-500">Resistance:</span>{" "}
          {formatStrike(structure?.resistance)}
          <span className="text-zinc-500"> (Δ </span>
          <span className="text-zinc-500">
            {formatDistance(structure?.distance_to_resistance)}
          </span>
          <span className="text-zinc-500">)</span>
        </div>
        <div>
          <span className="text-zinc-500">Support:</span>{" "}
          {formatStrike(structure?.support)}
          <span className="text-zinc-500"> (Δ </span>
          <span className="text-zinc-500">
            {formatDistance(structure?.distance_to_support)}
          </span>
          <span className="text-zinc-500">)</span>
        </div>
        <div>
          <span className="text-zinc-500">Gamma Wall:</span>{" "}
          {formatStrike(structure?.gamma_wall)}
          <span className="text-zinc-500"> (Δ </span>
          <span className="text-zinc-500">
            {formatDistance(structure?.distance_to_gamma_wall)}
          </span>
          <span className="text-zinc-500">)</span>
        </div>
        <div>
          <span className="text-zinc-500">Gamma Flip:</span>{" "}
          {formatStrike(structure?.gamma_flip)}
          <span className="text-zinc-500"> (Δ </span>
          <span className="text-zinc-500">
            {formatDistance(structure?.distance_to_gamma_flip)}
          </span>
          <span className="text-zinc-500">)</span>
        </div>
        <div>
          <span className="text-zinc-500">Dealer Pressure:</span>{" "}
          <span
            style={{ color: regimeColor[structure?.dealer_pressure ?? ""] }}
          >
            {regimeMap[structure?.dealer_pressure ?? ""] || "UNKNOWN"}
          </span>
        </div>
      </div>

      {structure?.message ? (
        <div className="mt-3 text-sm text-zinc-700">{structure.message}</div>
      ) : null}
    </div>
  );
}

function renderReadiness(
  readiness: TradingDashboardResponse["trade_readiness"],
) {
  if (!readiness) return null;

  const score = typeof readiness.score === "number" ? readiness.score : null;
  const isReady = score !== null && score >= 5;

  const transitionStrength =
    typeof readiness.transitionStrength === "number"
      ? readiness.transitionStrength
      : null;

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4">
      <div className="flex items-baseline justify-between gap-3">
        <div className="text-sm font-medium text-zinc-900">TRADE READINESS</div>
        {isReady ? (
          <div className="text-xs font-semibold text-yellow-600">
            ⚡ Setup Ready
          </div>
        ) : null}
      </div>

      <div className="mt-3 space-y-3 text-sm text-zinc-700">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
            State Transition
          </div>
          <div className="mt-1 font-mono">{readiness.transition ?? "-"}</div>
        </div>

        <div>
          <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
            Transition Strength
          </div>
          <div className="mt-1 font-mono">
            {transitionStrength !== null ? transitionStrength.toFixed(1) : "-"}
          </div>
        </div>

        <div>
          <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
            Trade Readiness
          </div>
          <div className="mt-1 grid grid-cols-1 gap-1">
            <div>
              <span className="text-zinc-500">Score:</span>{" "}
              {score !== null ? score : "-"}
            </div>
            <div>
              <span className="text-zinc-500">Action:</span>{" "}
              <span className="font-medium">{readiness.action ?? "-"}</span>
            </div>
          </div>
        </div>
      </div>

      {readiness.message ? (
        <div className="mt-2 text-sm text-zinc-700">{readiness.message}</div>
      ) : null}
    </div>
  );
}

function renderRecentSignals(
  recentSignals: TradingDashboardResponse["recent_signals"],
) {
  if (!recentSignals || recentSignals.length === 0) return null;

  const formatZ = (value: unknown) => {
    if (typeof value !== "number" || !Number.isFinite(value)) return "-";
    const normalized = Object.is(value, -0) ? 0 : value;
    const sign = normalized > 0 ? "+" : "";
    return `${sign}${normalized.toFixed(1)}`;
  };

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4">
      <div className="text-sm font-medium text-zinc-900">RECENT SIGNALS</div>

      <div className="mt-2 overflow-x-auto">
        <table className="w-full table-fixed font-mono text-sm text-zinc-700">
          <colgroup>
            <col style={{ width: 72 }} />
            <col style={{ width: 160 }} />
            <col style={{ width: 96 }} />
            <col style={{ width: 96 }} />
            <col style={{ width: 96 }} />
            <col style={{ width: 96 }} />
          </colgroup>
          <thead>
            <tr className="text-[11px] uppercase tracking-wide text-zinc-500">
              <th scope="col" className="py-0 pr-3 text-left font-medium">
                Time
              </th>
              <th scope="col" className="py-0 pr-3 text-left font-medium">
                State
              </th>
              <th scope="col" className="py-0 pl-3 text-right font-medium">
                ImbZ
              </th>
              <th scope="col" className="py-0 pl-3 text-right font-medium">
                ΔImbZ
              </th>
              <th scope="col" className="py-0 pl-3 text-right font-medium">
                ΔVolZ
              </th>
              <th scope="col" className="py-0 pl-3 text-right font-medium">
                ΔPxZ
              </th>
            </tr>
          </thead>
          <tbody>
            {recentSignals.slice(0, 8).map((s, idx) => (
              <tr key={`${s.time ?? "-"}-${s.state ?? "-"}-${idx}`}>
                <td className="whitespace-nowrap py-0 pr-3 text-zinc-500">
                  {s.time}
                </td>
                <td className="truncate py-0 pr-3">{s.state ?? "-"}</td>
                <td className="py-0 pl-3 text-right">
                  {formatZ(s.imbalance_z)} |{" "}
                  {getSignalArrow(s.imbalance_change_z ?? 0)}
                </td>
                <td className="py-0 pl-3 text-right">
                  {formatZ(s.imbalance_change_z)} |{" "}
                  {getSignalArrow(s.imbalance_change_z ?? 0)}
                </td>
                <td className="py-0 pl-3 text-right">
                  {formatZ(s.volume_change_z)} |{" "}
                  {getSignalArrow(s.volume_change_z ?? 0)}
                </td>
                <td className="py-0 pl-3 text-right">
                  {formatZ(s.price_change_z)} |{" "}
                  {getSignalArrow(s.price_change_z ?? 0)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function renderMicrostructure(
  micro: TradingDashboardResponse["microstructure"],
  duration: number,
) {
  if (!micro) {
    return (
      <div className="rounded-xl border border-zinc-200 bg-white p-4">
        <div className="text-sm font-medium text-zinc-900">
          MICRO STRUCTURE SIGNAL
        </div>
        <div className="mt-2 text-sm text-zinc-600">No data</div>
      </div>
    );
  }

  let stability = "Noise";
  if (duration >= 3) stability = "Stable";
  if (duration >= 6) stability = "Strong";

  const imbalanceArrow = getSignalArrow(micro.imbalance_change_z ?? 0);
  const volumeArrow = getSignalArrow(micro.volume_change_z ?? 0);
  const priceArrow = getSignalArrow(micro.price_change_z ?? 0);

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4">
      <div className="text-sm font-medium text-zinc-900">
        MICROSTRUCTURE SIGNAL
      </div>

      <div className="mt-2 grid grid-cols-1 gap-1 text-sm text-zinc-700">
        <div>
          <span className="text-zinc-500">State:</span> {micro.state ?? "-"}
        </div>
        <div>
          <span className="text-zinc-500">Signal Strength:</span>{" "}
          {typeof micro.score === "number" ? micro.score.toFixed(2) : "-"}
        </div>
        <div>
          <span className="text-zinc-500">Signal Duration:</span> {duration}s
        </div>
        <div>
          <span className="text-zinc-500">Signal Stability:</span> {stability}
        </div>
        <div>
          <span className="text-zinc-500">Imbalance change:</span>{" "}
          {imbalanceArrow}
        </div>
        <div>
          <span className="text-zinc-500">Volume change:</span> {volumeArrow}
        </div>
        <div>
          <span className="text-zinc-500">Price change:</span> {priceArrow}
        </div>
      </div>

      {micro.message ? (
        <div className="mt-3 text-sm text-zinc-700">{micro.message}</div>
      ) : null}
    </div>
  );
}

type TradingDashboardProps = {
  variant?: "default" | "aside";
  showMicrostructure?: boolean;
};

export default function TradingDashboard({
  variant = "default",
  showMicrostructure,
}: TradingDashboardProps) {
  const [data, setData] = useState<TradingDashboardResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null);
  const [signalStartTime, setSignalStartTime] = useState<number | null>(null);
  const [currentState, setCurrentState] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);

  const currentStateRef = useRef<string | null>(null);

  useEffect(() => {
    currentStateRef.current = currentState;
  }, [currentState]);

  useEffect(() => {
    let cancelled = false;

    async function fetchDashboard() {
      try {
        setError(null);
        const res = await api.get<TradingDashboardResponse>(
          "/api/trading-dashboard/latest",
        );
        const json = res.data;

        const newState = json.microstructure?.state ?? null;

        if (!cancelled && newState !== currentStateRef.current) {
          setCurrentState(newState);
          setSignalStartTime(Date.now());
          setDuration(0);
        }

        if (!cancelled) {
          setData(json);
          setLastUpdatedAt(new Date());
        }
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof Error ? err.message : "dashboard fetch failed";
        setError(msg);
      }
    }

    fetchDashboard();
    const id = window.setInterval(fetchDashboard, 2_000);

    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (signalStartTime) {
        const seconds = Math.floor((Date.now() - signalStartTime) / 1000);
        setDuration(seconds);
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [signalStartTime]);

  const price = useMemo(() => data?.price ?? null, [data]);
  const microstructure = useMemo(() => data?.microstructure ?? null, [data]);
  const structure = useMemo(() => data?.structure ?? null, [data]);
  const readiness = useMemo(() => data?.trade_readiness ?? null, [data]);
  const recentSignals = useMemo(() => data?.recent_signals ?? null, [data]);

  const lastUpdateText = useMemo(() => {
    if (!lastUpdatedAt) return "-";
    return lastUpdatedAt.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
  }, [lastUpdatedAt]);

  const shouldShowMicrostructure = showMicrostructure ?? variant !== "aside";

  const cardsLayoutClassName =
    variant === "aside"
      ? "grid grid-cols-1 gap-4"
      : "grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4";

  return (
    <div className="space-y-4">
      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <div className={cardsLayoutClassName}>
        {shouldShowMicrostructure
          ? renderMicrostructure(microstructure, duration)
          : null}
        {renderStructure(structure, price, lastUpdateText)}
        {renderReadiness(readiness)}
      </div>

      {renderRecentSignals(recentSignals)}
    </div>
  );
}
