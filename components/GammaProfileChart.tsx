"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
  type ChartData,
  type ChartOptions,
  type ScriptableContext,
  type TooltipItem,
} from "chart.js";
import { Chart } from "react-chartjs-2";
import { api } from "@/lib/api";

ChartJS.register(
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
);

type GexProfilePoint = {
  strike: number;
  net_gex: number;
};

type GexLatestResponse = {
  timestamp: string;
  gamma_wall: number;
  gamma_flip: number;
  profile: GexProfilePoint[];
};

type XYPoint = { x: number; y: number };

function formatNumber(value: number) {
  return value.toLocaleString("en-IN");
}

function formatCompact(value: number) {
  const abs = Math.abs(value);
  if (abs >= 1e12) return `${(value / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${(value / 1e3).toFixed(2)}K`;
  return formatNumber(value);
}

export default function GammaProfileChart() {
  const [data, setData] = useState<GexLatestResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchGex() {
      try {
        setError(null);
        const res = await api.get<GexLatestResponse>("/api/gex/latest");
        if (cancelled) return;
        setData(res.data);
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "Failed to fetch GEX");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchGex();
    const intervalId = window.setInterval(fetchGex, 30_000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, []);

  const bars = useMemo(() => {
    const profile = data?.profile;
    if (!Array.isArray(profile)) return [];

    return profile
      .filter(
        (p) =>
          p &&
          typeof p.strike === "number" &&
          typeof p.net_gex === "number" &&
          Number.isFinite(p.strike) &&
          Number.isFinite(p.net_gex),
      )
      .map((p) => ({ x: p.net_gex, y: p.strike }) satisfies XYPoint);
  }, [data]);

  const { minStrike, maxStrike, minGex, maxGex } = useMemo(() => {
    if (bars.length === 0) {
      return { minStrike: 0, maxStrike: 0, minGex: 0, maxGex: 0 };
    }

    let minS = bars[0]!.y;
    let maxS = bars[0]!.y;
    let minX = bars[0]!.x;
    let maxX = bars[0]!.x;

    for (const p of bars) {
      if (p.y < minS) minS = p.y;
      if (p.y > maxS) maxS = p.y;
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
    }

    return { minStrike: minS, maxStrike: maxS, minGex: minX, maxGex: maxX };
  }, [bars]);

  const chartData = useMemo<ChartData<"bar" | "line", XYPoint[]>>(() => {
    const flip = data?.gamma_flip;
    const wall = data?.gamma_wall;

    const zeroLine: XYPoint[] =
      bars.length > 0
        ? [
            { x: 0, y: minStrike },
            { x: 0, y: maxStrike },
          ]
        : [];

    const gammaFlipLine: XYPoint[] =
      typeof flip === "number" && Number.isFinite(flip) && bars.length > 0
        ? [
            { x: minGex, y: flip },
            { x: maxGex, y: flip },
          ]
        : [];

    const gammaWallLine: XYPoint[] =
      typeof wall === "number" && Number.isFinite(wall) && bars.length > 0
        ? [
            { x: minGex, y: wall },
            { x: maxGex, y: wall },
          ]
        : [];

    return {
      datasets: [
        {
          type: "bar" as const,
          label: "Gamma Exposure",
          data: bars,
          backgroundColor(ctx: ScriptableContext<"bar">) {
            const raw = ctx?.raw;
            if (!raw || typeof raw !== "object") return "rgba(255,209,102,0.8)";
            const point = raw as { x?: unknown; y?: unknown };
            const value = Number(point.x);
            return value >= 0
              ? "rgba(255,209,102,0.8)"
              : "rgba(255,99,132,0.8)";
          },
          borderWidth: 0,
          order: 1,
        },
        {
          type: "line" as const,
          label: "Zero",
          data: zeroLine,
          borderColor: "#FFFFFF",
          borderWidth: 1,
          pointRadius: 0,
          tension: 0,
          order: 5,
        },
        {
          type: "line" as const,
          label: "Gamma Flip",
          data: gammaFlipLine,
          borderColor: "#2EC4B6",
          borderDash: [6, 4],
          borderWidth: 2,
          pointRadius: 0,
          tension: 0,
          order: 6,
        },
        {
          type: "line" as const,
          label: "Gamma Wall",
          data: gammaWallLine,
          borderColor: "#FF9F1C",
          borderDash: [4, 4],
          borderWidth: 2,
          pointRadius: 0,
          tension: 0,
          order: 6,
        },
      ],
    };
  }, [data, bars, minStrike, maxStrike, minGex, maxGex]);

  const options = useMemo<ChartOptions<"bar">>(() => {
    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: false as const,
      indexAxis: "y",
      interaction: {
        mode: "nearest" as const,
        axis: "xy" as const,
        intersect: false,
      },
      plugins: {
        legend: {
          display: false,
        },
        tooltip: {
          callbacks: {
            title(items: TooltipItem<"bar">[]) {
              const item = items?.[0];
              if (!item) return "";

              const label = item.dataset?.label;
              if (label && label !== "Gamma Exposure") return label;

              const raw = item.raw;
              if (!raw || typeof raw !== "object") return "";
              const point = raw as { x?: unknown; y?: unknown };
              return `Strike: ${formatNumber(Number(point.y))}`;
            },
            label(item: TooltipItem<"bar">) {
              const raw = item.raw;
              if (!raw || typeof raw !== "object") return "";

              const label = item.dataset?.label;
              const point = raw as { x?: unknown; y?: unknown };
              if (label && label !== "Gamma Exposure") {
                return `Strike: ${formatNumber(Number(point.y))}`;
              }

              return `Net GEX: ${formatCompact(Number(point.x))}`;
            },
          },
        },
      },
      scales: {
        x: {
          type: "linear",
          title: {
            display: true,
            text: "Gamma Exposure",
            color: "#52525b",
          },
          ticks: {
            color: "#52525b",
            callback: (v: unknown) => formatCompact(Number(v)),
          },
          grid: {
            color: "rgba(24, 24, 27, 0.08)",
          },
        },
        y: {
          type: "linear",
          title: {
            display: true,
            text: "Strike",
            color: "#52525b",
          },
          ticks: {
            color: "#52525b",
            callback: (v: unknown) => formatNumber(Number(v)),
          },
          grid: {
            display: false,
          },
        },
      },
    };
  }, []);

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-sm font-medium text-zinc-900">Gamma Profile</div>
          <div className="mt-1 text-xs text-zinc-500">
            {loading
              ? "Loading…"
              : error
                ? "Error"
                : data?.timestamp
                  ? `As of ${new Date(data.timestamp).toLocaleTimeString()}`
                  : "-"}
          </div>
        </div>

        <div className="text-xs text-zinc-600">Polling every 30s</div>
      </div>

      {error ? (
        <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <div className="mt-3 grid grid-cols-1 gap-2 text-xs text-zinc-600 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-amber-300" />
          <span>Positive gamma</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-rose-400" />
          <span>Negative gamma</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-7 border-t border-zinc-100" />
          <span>Zero</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-7 border-t-2 border-dashed border-teal-400" />
          <span>Gamma flip</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-7 border-t-2 border-dashed border-orange-400" />
          <span>Gamma wall</span>
        </div>
      </div>

      <div className="mt-4 h-96 md:h-128">
        <Chart
          type="bar"
          data={chartData as unknown as ChartData<"bar", XYPoint[]>}
          options={options}
        />
      </div>
    </div>
  );
}
