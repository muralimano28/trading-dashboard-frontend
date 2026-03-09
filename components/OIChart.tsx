"use client";

import React, { useMemo } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
} from "chart.js";
import { Line } from "react-chartjs-2";
import type { ATMStrikeMetricPoint } from "@/lib/api";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
);

function formatTimeLabel(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export default function OIChart({
  points,
}: {
  points: ATMStrikeMetricPoint[];
}) {
  const chartData = useMemo(() => {
    const labels = points.map((p) => formatTimeLabel(p.timestamp));

    return {
      labels,
      datasets: [
        {
          label: "ATM Call OI",
          data: points.map((p) => p.call_oi),
          borderColor: "#ef4444",
          backgroundColor: "rgba(239, 68, 68, 0.15)",
          tension: 0.25,
          pointRadius: 0,
        },
        {
          label: "ATM Put OI",
          data: points.map((p) => p.put_oi),
          borderColor: "#34d399",
          backgroundColor: "rgba(52, 211, 153, 0.15)",
          tension: 0.25,
          pointRadius: 0,
        },
      ],
    };
  }, [points]);

  const options = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: "#18181b" },
        },
        tooltip: {
          enabled: true,
        },
      },
      scales: {
        x: {
          ticks: { color: "#52525b" },
          grid: { color: "rgba(228, 228, 231, 1)" },
        },
        y: {
          ticks: { color: "#52525b" },
          grid: { color: "rgba(228, 228, 231, 1)" },
        },
      },
    }),
    [],
  );

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4">
      <div className="mb-3 text-sm font-medium text-zinc-900">
        ATM OI Over Time
      </div>
      <div className="h-[320px]">
        <Line data={chartData} options={options} />
      </div>
    </div>
  );
}
