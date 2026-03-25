"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
} from "chart.js";
import { MatrixController, MatrixElement } from "chartjs-chart-matrix";
import { Chart } from "react-chartjs-2";
import { api } from "@/lib/api";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  MatrixController,
  MatrixElement,
);

const spotLineOnTopPlugin = {
  id: "spotLineOnTop",
  afterDatasetsDraw(chart) {
    const datasets = chart?.data?.datasets ?? [];
    datasets.forEach((ds, datasetIndex) => {
      if (ds?.type !== "line") return;
      const meta = chart.getDatasetMeta(datasetIndex);
      if (!meta || meta.hidden) return;
      meta.controller.draw();
    });
  },
};

function formatNumber(value) {
  if (value === null || value === undefined) return "-";
  return Number(value).toLocaleString("en-IN");
}

function dominanceLabel(call, put) {
  const c = typeof call === "number" ? call : 0;
  const p = typeof put === "number" ? put : 0;
  const denom = c + p;
  if (denom <= 0) return "BALANCED";
  const d = (c - p) / denom;
  if (d > 0.15) return "CALL";
  if (d < -0.15) return "PUT";
  return "BALANCED";
}

function getTodayISODate() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function formatTime(value) {
  if (!value) return "-";
  const d = typeof value === "string" ? new Date(value) : value;
  if (!(d instanceof Date) || Number.isNaN(d.getTime())) return "-";
  return d.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

export default function LiquidityHeatmap({ initialDate }) {
  const [selectedDate, setSelectedDate] = useState(
    initialDate ?? getTodayISODate(),
  );
  const [timestamps, setTimestamps] = useState([]);
  const [strikes, setStrikes] = useState([]);
  const [triplets, setTriplets] = useState([]);
  const [spot, setSpot] = useState([]);
  const [clusterPath, setClusterPath] = useState([]);
  const [callWallPath, setCallWallPath] = useState([]);
  const [putWallPath, setPutWallPath] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    let intervalId;

    async function fetchHeatmap() {
      try {
        setLoading(true);
        setError(null);

        const res = await api.get("/api/liquidity-heatmap", {
          params: { date: selectedDate },
        });

        if (cancelled) return;

        setTimestamps(
          Array.isArray(res.data?.timestamps) ? res.data.timestamps : [],
        );
        setStrikes(Array.isArray(res.data?.strikes) ? res.data.strikes : []);
        setTriplets(Array.isArray(res.data?.data) ? res.data.data : []);
        setSpot(Array.isArray(res.data?.spot) ? res.data.spot : []);
        setClusterPath(
          Array.isArray(res.data?.cluster_path) ? res.data.cluster_path : [],
        );
        setCallWallPath(
          Array.isArray(res.data?.call_wall_path)
            ? res.data.call_wall_path
            : [],
        );
        setPutWallPath(
          Array.isArray(res.data?.put_wall_path) ? res.data.put_wall_path : [],
        );

        setLastUpdated(new Date());
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "Failed to fetch heatmap");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchHeatmap();

    intervalId = setInterval(() => {
      fetchHeatmap();
    }, 30_000);

    return () => {
      cancelled = true;
      if (intervalId) clearInterval(intervalId);
    };
  }, [selectedDate]);

  const { matrixData, p95Value, xLabels, yMin, yMax, strikeStep } =
    useMemo(() => {
      const x = timestamps;
      const yNumeric = strikes;

      const data = [];

      const oiValues = [];
      for (const t of triplets) {
        const total = t?.[4];
        if (typeof total === "number") oiValues.push(total);
      }
      const sorted = [...oiValues].sort((a, b) => a - b);
      const p95 =
        sorted.length === 0 ? 0 : sorted[Math.floor(sorted.length * 0.95)];

      for (const t of triplets) {
        const timeIndex = t?.[0];
        const strikeIndex = t?.[1];
        const call = t?.[2];
        const put = t?.[3];
        const total = t?.[4];
        const cluster = t?.[5];
        const vacuum = t?.[6];

        if (
          typeof timeIndex !== "number" ||
          typeof strikeIndex !== "number" ||
          typeof call !== "number" ||
          typeof put !== "number" ||
          typeof total !== "number" ||
          typeof cluster !== "boolean" ||
          typeof vacuum !== "boolean"
        ) {
          continue;
        }

        const timeLabel = x[timeIndex];
        const strikeValue = yNumeric[strikeIndex];
        if (timeLabel === undefined || strikeValue === undefined) continue;

        data.push({
          x: timeLabel,
          y: strikeValue,
          call,
          put,
          total,
          cluster,
          vacuum,
        });
      }

      const sortedStrikes = [...yNumeric]
        .filter((n) => typeof n === "number")
        .sort((a, b) => a - b);
      const minStrike = sortedStrikes.length ? sortedStrikes[0] : 0;
      const maxStrike = sortedStrikes.length
        ? sortedStrikes[sortedStrikes.length - 1]
        : 0;
      const step =
        sortedStrikes.length >= 2
          ? Math.abs(sortedStrikes[1] - sortedStrikes[0])
          : 50;

      return {
        matrixData: data,
        p95Value: p95,
        xLabels: x,
        yMin: minStrike,
        yMax: maxStrike,
        strikeStep: step,
      };
    }, [timestamps, strikes, triplets]);

  const spotLine = useMemo(() => {
    return spot
      .filter(
        (p) =>
          p &&
          typeof p.time === "string" &&
          (typeof p.price === "number" || typeof p.price === "string"),
      )
      .map((p) => ({ x: p.time, y: Number(p.price) }))
      .filter((p) => Number.isFinite(p.y));
  }, [spot]);

  const clusterLine = useMemo(() => {
    return clusterPath
      .filter(
        (p) =>
          p &&
          typeof p.time === "string" &&
          (typeof p.strike === "number" || typeof p.strike === "string"),
      )
      .map((p) => ({ x: p.time, y: Number(p.strike) }))
      .filter((p) => Number.isFinite(p.y));
  }, [clusterPath]);

  const callWallLine = useMemo(() => {
    return callWallPath
      .filter(
        (p) =>
          p &&
          typeof p.time === "string" &&
          (typeof p.strike === "number" || typeof p.strike === "string"),
      )
      .map((p) => ({ x: p.time, y: Number(p.strike) }))
      .filter((p) => Number.isFinite(p.y));
  }, [callWallPath]);

  const putWallLine = useMemo(() => {
    return putWallPath
      .filter(
        (p) =>
          p &&
          typeof p.time === "string" &&
          (typeof p.strike === "number" || typeof p.strike === "string"),
      )
      .map((p) => ({ x: p.time, y: Number(p.strike) }))
      .filter((p) => Number.isFinite(p.y));
  }, [putWallPath]);

  const chartData = useMemo(() => {
    return {
      datasets: [
        {
          type: "matrix",
          label: "Liquidity",
          data: matrixData,
          order: 1,
          backgroundColor(context) {
            const cell = context?.dataset?.data?.[context.dataIndex];
            const call = cell?.call ?? 0;
            const put = cell?.put ?? 0;
            const total = cell?.total ?? 0;
            const cluster = cell?.cluster ?? false;
            const vacuum = cell?.vacuum ?? false;

            const denom = call + put;
            const dominance = denom > 0 ? (call - put) / denom : 0;

            const liquidity = p95Value > 0 ? Math.min(total / p95Value, 1) : 0;
            const intensity = Math.pow(liquidity, 0.7);

            if (vacuum) {
              return "rgba(200, 200, 200, 0.15)";
            }

            let baseColor;
            if (dominance > 0.15) baseColor = [220, 60, 60];
            else if (dominance < -0.15) baseColor = [60, 180, 90];
            else baseColor = [70, 120, 220];

            if (cluster) {
              return `rgba(${baseColor[0]}, ${baseColor[1]}, ${baseColor[2]}, ${Math.min(
                intensity * 1.4,
                1,
              )})`;
            }

            return `rgba(${baseColor[0]}, ${baseColor[1]}, ${baseColor[2]}, ${intensity})`;
          },
          borderWidth(context) {
            const cell = context?.dataset?.data?.[context.dataIndex];
            return cell?.cluster ? 1.5 : 0;
          },
          borderColor(context) {
            const cell = context?.dataset?.data?.[context.dataIndex];
            return cell?.cluster ? "rgba(255, 255, 255, 0.6)" : "transparent";
          },
          width: ({ chart }) => {
            const area = chart?.chartArea;
            if (!area || xLabels.length === 0) return 0;
            return area.width / xLabels.length;
          },
          height: ({ chart }) => {
            const area = chart?.chartArea;
            if (!area || strikes.length === 0) return 0;
            return area.height / strikes.length;
          },
        },
        {
          type: "line",
          label: "Cluster",
          data: clusterLine,
          order: 7,
          borderColor: "#FFFFFF",
          borderWidth: 2,
          borderDash: [6, 4],
          pointRadius: 0,
          pointHitRadius: 10,
          stepped: "after",
          yAxisID: "y",
        },
        {
          type: "line",
          label: "Call Wall",
          data: callWallLine,
          order: 8,
          borderColor: "#FFA500",
          borderWidth: 2,
          borderDash: [2, 3],
          pointRadius: 0,
          pointHitRadius: 10,
          stepped: "after",
          yAxisID: "y",
        },
        {
          type: "line",
          label: "Put Wall",
          data: putWallLine,
          order: 8,
          borderColor: "#00E5FF",
          borderWidth: 2,
          borderDash: [2, 3],
          pointRadius: 0,
          pointHitRadius: 10,
          stepped: "after",
          yAxisID: "y",
        },
        {
          type: "line",
          label: "Spot",
          data: spotLine,
          order: 10,
          borderColor: "#FFD700",
          borderWidth: 3,
          pointRadius: 0,
          pointHitRadius: 10,
          tension: 0,
          yAxisID: "y",
        },
      ],
    };
  }, [
    matrixData,
    p95Value,
    spotLine,
    clusterLine,
    callWallLine,
    putWallLine,
    xLabels.length,
    strikes.length,
  ]);

  const options = useMemo(() => {
    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: {
        mode: "nearest",
        axis: "xy",
        intersect: false,
      },
      plugins: {
        legend: {
          display: false,
        },
        tooltip: {
          callbacks: {
            title(items) {
              const item = items?.[0];
              if (!item) return "";

              const label = item.dataset?.label;
              if (
                label === "Call Wall" ||
                label === "Put Wall" ||
                label === "Cluster" ||
                label === "Spot"
              ) {
                return label;
              }

              const raw = item.raw;
              if (!raw) return "";
              return `Time: ${raw.x}`;
            },
            label(item) {
              const raw = item?.raw;
              if (!raw) return "";
              const label = item.dataset?.label;

              if (label === "Call Wall" || label === "Put Wall") {
                return `Strike: ${formatNumber(raw.y)}`;
              }

              if (label === "Cluster") {
                return `Strike: ${formatNumber(raw.y)}`;
              }

              if (label === "Spot") {
                return `Spot: ${formatNumber(raw.y)}`;
              }
              return `Strike: ${formatNumber(raw.y)}`;
            },
            afterLabel(item) {
              const raw = item?.raw;
              if (!raw) return "";
              const label = item.dataset?.label;

              if (label === "Call Wall" || label === "Put Wall") {
                return `Time: ${raw.x}`;
              }

              if (label === "Cluster") {
                return `Time: ${raw.x}`;
              }

              if (label === "Spot") return "";
              const call = raw.call ?? 0;
              const put = raw.put ?? 0;
              const total = raw.total ?? 0;
              const cluster = raw.cluster ?? false;
              const vacuum = raw.vacuum ?? false;
              return [
                `Call OI: ${formatNumber(call)}`,
                `Put OI: ${formatNumber(put)}`,
                `Liquidity: ${formatNumber(total)}`,
                `Dominance: ${dominanceLabel(call, put)}`,
                `Cluster: ${cluster ? "Yes" : "No"}`,
                `Vacuum: ${vacuum ? "Yes" : "No"}`,
              ];
            },
          },
        },
      },
      scales: {
        x: {
          type: "category",
          labels: xLabels,
          title: { display: true, text: "Time", color: "#52525b" },
          ticks: { color: "#52525b", maxRotation: 0, autoSkip: true },
          grid: { display: false },
        },
        y: {
          type: "linear",
          min: yMin,
          max: yMax,
          title: { display: true, text: "Strike", color: "#52525b" },
          ticks: {
            color: "#52525b",
            stepSize: strikeStep,
            callback: (value) => Number(value).toLocaleString("en-IN"),
          },
          grid: { display: false },
          reverse: false,
        },
      },
    };
  }, [xLabels, yMin, yMax, strikeStep]);

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-sm font-medium text-zinc-900">
            Liquidity Heatmap
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            {loading
              ? "Loading…"
              : error
                ? "Error"
                : `Last update: ${formatTime(lastUpdated)} • p95: ${formatNumber(p95Value)} (normalized)`}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs text-zinc-600" htmlFor="heatmap-date">
            Date
          </label>
          <input
            id="heatmap-date"
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900"
          />
        </div>
      </div>

      {error ? (
        <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <div className="mt-3 grid grid-cols-1 gap-2 text-xs text-zinc-600 sm:grid-cols-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-red-500" />
          <span>Call dominance (potential resistance)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
          <span>Put dominance (potential support)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-blue-500" />
          <span>Balanced liquidity (price magnet)</span>
        </div>
      </div>

      <div className="mt-2 grid grid-cols-1 gap-2 text-xs text-zinc-600 sm:grid-cols-3">
        <div className="flex items-center gap-2">
          <span className="w-7 border-t-2 border-yellow-400" />
          <span>Spot price</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-7 border-t-2 border-dashed border-zinc-100" />
          <span>Liquidity cluster</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-7 border-t-2 border-dotted border-orange-400" />
          <span>Call wall (resistance)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-7 border-t-2 border-dotted border-cyan-400" />
          <span>Put wall (support)</span>
        </div>
      </div>

      <div className="mt-4 h-96 md:h-128">
        <Chart
          type="matrix"
          data={chartData}
          options={options}
          plugins={[spotLineOnTopPlugin]}
        />
      </div>
    </div>
  );
}
