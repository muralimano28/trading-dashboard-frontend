"use client";

import React, { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";

type MicrostructureRow = {
  level: string;
  strike: number;
  call_velocity: number | null;
  put_velocity: number | null;
  velocity_state?: string | null;
  cluster_state?: string | null;
  acceleration_event?: string | null;
  volume_pressure?: string | null;
};

type ATMMicrostructureLatestResponse = {
  spot: number | string;
  atm_strike?: number | string;
  panel: MicrostructureRow[];
};

type SpotRow = {
  type: "spot";
  price: number;
};

function isSpotRow(row: MicrostructureRow | SpotRow): row is SpotRow {
  return (row as SpotRow).type === "spot";
}

function accelerationMarker(event: unknown) {
  if (!event || event === "none") return null;
  if (event === "call_accel_spike")
    return <span className="text-red-500">⚡</span>;
  if (event === "put_accel_spike")
    return <span className="text-green-500">⚡</span>;
  if (event === "both_accel")
    return <span className="text-yellow-500">⚡</span>;
  return null;
}

function volumeIndicator(state: unknown) {
  if (state === "call_volume_dominant") {
    return <div className="h-3.5 w-1 rounded-sm bg-red-500" />;
  }
  if (state === "put_volume_dominant") {
    return <div className="h-3.5 w-1 rounded-sm bg-green-500" />;
  }
  return <div className="h-3.5 w-1 rounded-sm bg-zinc-600" />;
}

function velocityArrow(v: unknown) {
  if (v === null || v === undefined) return "•";
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return "•";
  if (n > 0) return "⇈";
  if (n < 0) return "⇊";
  return "⇔";
}

function normalizeClusterState(state: unknown) {
  if (typeof state !== "string") return "";
  return state.trim().toLowerCase().replace(/-/g, "_");
}

function getVelocityState(row: MicrostructureRow) {
  return normalizeClusterState(row.velocity_state ?? row.cluster_state);
}

function clusterBackground(state: unknown) {
  const s = normalizeClusterState(state);
  if (s === "call_build") return "rgba(239, 68, 68, 0.15)";
  if (s === "put_build") return "rgba(34, 197, 94, 0.15)";
  if (s === "call_unwind") return "rgba(245, 158, 11, 0.15)";
  if (s === "put_unwind") return "rgba(59, 130, 246, 0.15)";
  return "transparent";
}

function clusterColor(state: unknown) {
  const s = normalizeClusterState(state);
  if (s === "call_build") return "#ef4444";
  if (s === "put_build") return "#22c55e";
  if (s === "call_unwind") return "#f59e0b";
  if (s === "put_unwind") return "#3b82f6";
  return "#888888";
}

function clusterIcon(state: unknown) {
  const s = normalizeClusterState(state);
  if (s === "call_build") return "↥";
  if (s === "put_build") return "↥";
  if (s === "call_unwind") return "↧";
  if (s === "put_unwind") return "↧";
  return "↹";
}

export default function ATMMicrostructureLadder() {
  const [data, setData] = useState<ATMMicrostructureLatestResponse | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchMicrostructure() {
      try {
        setError(null);
        const res = await api.get<ATMMicrostructureLatestResponse>(
          "/api/atm-microstructure/latest",
        );
        if (cancelled) return;
        setData(res.data);
        setLastUpdated(new Date());
      } catch (e) {
        if (cancelled) return;
        setError(
          e instanceof Error ? e.message : "Failed to fetch microstructure",
        );
      }
    }

    fetchMicrostructure();
    const intervalId = window.setInterval(fetchMicrostructure, 10_000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, []);

  const levels = useMemo(() => {
    const panel = data?.panel;
    if (!Array.isArray(panel)) return [];
    return [...panel]
      .filter((r) => r && typeof r.strike === "number")
      .sort((a, b) => b.strike - a.strike)
      .slice(0, 5);
  }, [data]);

  const ladderWithSpot = useMemo<Array<MicrostructureRow | SpotRow>>(() => {
    const spotRaw = data?.spot;
    const spot = typeof spotRaw === "number" ? spotRaw : Number(spotRaw);
    if (!Number.isFinite(spot) || levels.length === 0)
      return levels as Array<MicrostructureRow | SpotRow>;

    const ladder = levels;
    const next: Array<MicrostructureRow | SpotRow> = [];

    for (let i = 0; i < ladder.length; i++) {
      const row = ladder[i]!;
      next.push(row);

      if (i >= ladder.length - 1) continue;
      const after = ladder[i + 1]!;

      if (spot < row.strike && spot > after.strike) {
        next.push({ type: "spot", price: spot } satisfies SpotRow);
      }
    }

    if (spot >= ladder[0]!.strike) {
      return [{ type: "spot", price: spot } satisfies SpotRow, ...ladder];
    }

    if (spot <= ladder[ladder.length - 1]!.strike) {
      return [...next, { type: "spot", price: spot } satisfies SpotRow];
    }

    return next;
  }, [data?.spot, levels]);

  const headerSubtitle = useMemo(() => {
    if (error) return "Error";
    if (!lastUpdated) return "Loading…";
    return `Updated ${lastUpdated.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    })}`;
  }, [error, lastUpdated]);

  return (
    <div className="min-w-0 w-full rounded-xl border border-zinc-200 bg-white p-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="text-sm font-medium text-zinc-900">
            ATM Microstructure
          </div>
          <div className="mt-1 text-xs text-zinc-500">{headerSubtitle}</div>
        </div>
      </div>

      {error ? (
        <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <div className="mt-3 overflow-hidden rounded-lg border border-zinc-200">
        <div className="grid grid-cols-[64px_80px_36px_1fr_1fr_36px] gap-0 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-600">
          <div>Level</div>
          <div>Strike</div>
          <div className="text-center">Vol</div>
          <div className="text-center">Call OI</div>
          <div className="text-center">Put OI</div>
          <div className="text-center">Accel</div>
        </div>

        {ladderWithSpot.map((row, i) => {
          if (isSpotRow(row)) {
            return (
              <div
                key={`spot-${i}`}
                className="flex items-center justify-center border-t border-zinc-200 px-3 py-1.5 font-mono text-sm font-semibold text-yellow-500"
              >
                ● {Math.round(row.price).toLocaleString("en-IN")}
              </div>
            );
          }

          const velocityState = getVelocityState(row);
          const color = clusterColor(velocityState);
          const isATM = row.level === "ATM";
          const backgroundColor = isATM
            ? "rgb(244, 244, 245)"
            : clusterBackground(velocityState);

          return (
            <div
              key={`${row.level}-${row.strike}`}
              className={
                "grid grid-cols-[64px_80px_36px_1fr_1fr_36px] items-center gap-0 border-t border-zinc-200 px-3 py-2 font-mono text-sm"
              }
              style={{ backgroundColor }}
            >
              <div className="flex items-center gap-2 text-xs text-zinc-700">
                <span
                  style={{ color }}
                  className="w-3 text-center text-sm font-semibold leading-none"
                >
                  {clusterIcon(velocityState)}
                </span>
                <span>{row.level}</span>
              </div>

              <div className="text-xs text-zinc-900">
                {row.strike.toLocaleString("en-IN")}
              </div>

              <div
                className="flex justify-center"
                title="Call/Put volume dominance"
              >
                {volumeIndicator(row.volume_pressure)}
              </div>

              <div className="text-center text-lg text-zinc-700">
                {velocityArrow(row.call_velocity)}
              </div>

              <div className="text-center text-lg text-zinc-700">
                {velocityArrow(row.put_velocity)}
              </div>

              <div
                className="flex justify-center text-base"
                title={
                  row.acceleration_event && row.acceleration_event !== "none"
                    ? "Positioning acceleration spike detected"
                    : ""
                }
              >
                {accelerationMarker(row.acceleration_event)}
              </div>
            </div>
          );
        })}

        {levels.length === 0 && !error ? (
          <div className="px-3 py-6 text-center text-sm text-zinc-500">
            No data
          </div>
        ) : null}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-zinc-600">
        <div className="flex items-center gap-2">
          <span
            className="h-2.5 w-2.5 rounded-sm"
            style={{ background: "#ef4444" }}
          />
          <span>Call build up</span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className="h-2.5 w-2.5 rounded-sm"
            style={{ background: "#22c55e" }}
          />
          <span>Put build up</span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className="h-2.5 w-2.5 rounded-sm"
            style={{ background: "#f59e0b" }}
          />
          <span>Call unwind</span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className="h-2.5 w-2.5 rounded-sm"
            style={{ background: "#3b82f6" }}
          />
          <span>Put unwind</span>
        </div>
      </div>
    </div>
  );
}
