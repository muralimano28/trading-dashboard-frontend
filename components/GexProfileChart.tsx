"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Chart as ChartJS,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  type ChartOptions,
  type TooltipItem,
} from "chart.js";
import { Chart } from "react-chartjs-2";
import { api } from "@/lib/api";

ChartJS.register(LinearScale, PointElement, LineElement, Tooltip, Legend);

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

export default function GexProfileChart() {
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

  const points = useMemo(() => {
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
      .map((p) => ({ x: p.net_gex, y: p.strike }));
  }, [data]);

  const { minGex, maxGex } = useMemo(() => {
    if (points.length === 0) return { minGex: 0, maxGex: 0 };
    let min = points[0]!.x;
    let max = points[0]!.x;
    for (const p of points) {
      if (p.x < min) min = p.x;
      if (p.x > max) max = p.x;
    }
    return { minGex: min, maxGex: max };
  }, [points]);

  const chartData = useMemo(() => {
    const wallStrike = data?.gamma_wall;
    const flipStrike = data?.gamma_flip;

    const wallLine =
      typeof wallStrike === "number" && Number.isFinite(wallStrike)
        ? [
            { x: 0, y: wallStrike },
            { x: maxGex, y: wallStrike },
          ]
        : [];

    const flipLine =
      typeof flipStrike === "number" && Number.isFinite(flipStrike)
        ? [
            { x: minGex, y: flipStrike },
            { x: maxGex, y: flipStrike },
          ]
        : [];

    return {
      datasets: [
        {
          type: "line" as const,
          label: "Gamma Exposure",
          data: points,
          borderColor: "#FFD166",
          borderWidth: 2,
          tension: 0.25,
          pointRadius: 3,
          pointHitRadius: 10,
          order: 1,
        },
        {
          type: "line" as const,
          label: "Gamma Wall",
          data: wallLine,
          borderColor: "#FF9F1C",
          borderDash: [6, 4],
          borderWidth: 2,
          pointRadius: 0,
          pointHitRadius: 10,
          tension: 0,
          order: 2,
        },
        {
          type: "line" as const,
          label: "Gamma Flip",
          data: flipLine,
          borderColor: "#2EC4B6",
          borderDash: [4, 4],
          borderWidth: 2,
          pointRadius: 0,
          pointHitRadius: 10,
          tension: 0,
          order: 2,
        },
      ],
    };
  }, [data, points, minGex, maxGex]);

  const options = useMemo<ChartOptions<"line">>(() => {
    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: false as const,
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
            title(items: TooltipItem<"line">[]) {
              const item = items?.[0];
              if (!item) return "";
              const raw = item.raw;
              if (!raw || typeof raw !== "object") return "";

              const point = raw as { x?: unknown; y?: unknown };
              return `Strike: ${formatNumber(Number(point.y))}`;
            },
            label(item: TooltipItem<"line">) {
              const raw = item?.raw;
              if (!raw || typeof raw !== "object") return "";

              const point = raw as { x?: unknown; y?: unknown };
              return `Net GEX: ${formatCompact(Number(point.x))}`;
            },
          },
        },
      },
      scales: {
        x: {
          type: "linear" as const,
          title: {
            display: true,
            text: "Net Gamma Exposure",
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
          type: "linear" as const,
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
          <div className="text-sm font-medium text-zinc-900">GEX Profile</div>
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

      <div className="mt-3 grid grid-cols-1 gap-2 text-xs text-zinc-600 sm:grid-cols-3">
        <div className="flex items-center gap-2">
          <span className="w-7 border-t-2 border-yellow-400" />
          <span>GEX curve</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-7 border-t-2 border-dashed border-orange-400" />
          <span>Gamma wall</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-7 border-t-2 border-dashed border-teal-400" />
          <span>Gamma flip</span>
        </div>
      </div>

      <div className="mt-4 h-80 md:h-96">
        <Chart type="line" data={chartData} options={options} />
      </div>
    </div>
  );
}
