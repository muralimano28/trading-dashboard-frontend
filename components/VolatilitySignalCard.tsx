import React from "react";

type VolatilitySignal = {
  range_ratio: number | null;
  velocity_ratio: number | null;
  volume_ratio: number | null;
  score: number;
  confidence: number;
  direction: "UP" | "DOWN" | null;
  state: string;
  entry_type: "AGGRESSIVE" | "CONFIRMED" | "STRONG" | "NONE";
  is_entry_trigger: boolean;
  is_valid_entry_window: boolean;
  is_fake_move: boolean;
  is_exhaustion: boolean;
};

// TODO: Add transition.

type VolatilitySignalCardProps = {
  signal: VolatilitySignal;
  variant?: "default" | "aside";
};

function clamp01(value: number) {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function formatRatio(value: number | null) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "-";
  return `${value.toFixed(1)}x`;
}

function getDecision(signal: VolatilitySignal) {
  if (signal.entry_type === "NONE") {
    return { label: "NO TRADE", className: "text-zinc-500" };
  }

  if (signal.direction === "UP") {
    return { label: "LONG", className: "text-green-600" };
  }

  if (signal.direction === "DOWN") {
    return { label: "SHORT", className: "text-red-600" };
  }

  return { label: "NO TRADE", className: "text-zinc-500" };
}

function getEntryTypeBadge(entryType: VolatilitySignal["entry_type"]) {
  if (entryType === "AGGRESSIVE") {
    return { label: "UNCONFIRMED", className: "bg-yellow-500" };
  }

  if (entryType === "CONFIRMED") {
    return { label: "CONFIRMED", className: "bg-blue-500" };
  }

  if (entryType === "STRONG") {
    return { label: "STRONG", className: "bg-green-600" };
  }

  return { label: "NONE", className: "bg-gray-500" };
}

function getTimingBadge(signal: VolatilitySignal) {
  if (signal.is_entry_trigger) {
    return { label: "TIMING: EARLY", className: "bg-blue-50 text-blue-700" };
  }

  if (signal.is_valid_entry_window) {
    return { label: "TIMING: ACTIVE", className: "bg-green-50 text-green-700" };
  }

  return { label: "TIMING: LATE", className: "bg-zinc-100 text-zinc-700" };
}

function normalizeState(raw: string) {
  return (raw ?? "").trim().toUpperCase();
}

function getStatePill(state: string) {
  const s = normalizeState(state);

  if (s === "FAKE_MOVE") {
    return { label: "FAKE MOVE", className: "bg-red-50 text-red-700" };
  }

  if (s === "EXHAUSTION") {
    return {
      label: "EXHAUSTION",
      className: "bg-purple-50 text-purple-700",
    };
  }

  if (s === "HIGH_VOLATILITY") {
    return {
      label: "HIGH VOLATILITY",
      className: "bg-green-50 text-green-700",
    };
  }

  if (s === "TRADABLE") {
    return { label: "TRADABLE", className: "bg-yellow-50 text-yellow-800" };
  }

  if (s === "LOW_VOLATILITY") {
    return { label: "LOW VOLATILITY", className: "bg-zinc-100 text-zinc-700" };
  }

  if (s.length > 0) {
    return {
      label: s.replaceAll("_", " "),
      className: "bg-zinc-100 text-zinc-700",
    };
  }

  return { label: "-", className: "bg-zinc-100 text-zinc-700" };
}

function getConfidenceColor(confidence01: number) {
  if (confidence01 < 0.3) return "bg-red-500";
  if (confidence01 < 0.6) return "bg-yellow-500";
  return "bg-green-500";
}

function getMetricTone(value: number | null) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "text-zinc-500";
  }

  if (value > 1.5) return "text-green-700";
  if (value < 1) return "text-zinc-400";
  return "text-zinc-700";
}

export default function VolatilitySignalCard({
  signal,
  variant = "default",
}: VolatilitySignalCardProps) {
  const decision = getDecision(signal);
  const timing = getTimingBadge(signal);
  const statePill = getStatePill(signal.state);
  const entryType = getEntryTypeBadge(signal.entry_type);

  const confidence01 = clamp01(signal.confidence);
  const confidencePct = Math.round(confidence01 * 100);
  const confidenceBarClass = getConfidenceColor(confidence01);

  const warnings: string[] = [];
  if (signal.is_fake_move) warnings.push("Fake Move Detected");
  if (signal.is_exhaustion) warnings.push("Exhaustion Detected");

  const isAside = variant === "aside";
  const decisionClassName = isAside ? "text-2xl" : "text-3xl";
  const cardPaddingClassName = isAside ? "p-3" : "p-4";
  const headerGapClassName = isAside ? "gap-2" : "gap-3";
  const sectionSpacingClassName = isAside ? "mt-2" : "mt-3";
  const metricsGridClassName = isAside
    ? "mt-3 grid grid-cols-3 gap-2"
    : "mt-4 grid grid-cols-3 gap-3";
  const warningSpacingClassName = isAside ? "mt-3" : "mt-4";

  return (
    <div className={`rounded-2xl bg-white shadow-md ${cardPaddingClassName}`}>
      <div className={`flex items-start justify-between ${headerGapClassName}`}>
        <div
          className={`${decisionClassName} font-bold leading-none ${decision.className}`}
        >
          {decision.label}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {entryType.label !== "NONE" && (
            <div
              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold text-white ${entryType.className}`}
            >
              {entryType.label}
            </div>
          )}
          <div
            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${timing.className}`}
          >
            {timing.label}
          </div>
        </div>
      </div>

      <div className={sectionSpacingClassName}>
        <span
          className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold ${statePill.className}`}
        >
          {statePill.label}
        </span>
      </div>

      <div className={sectionSpacingClassName}>
        <div className="flex items-baseline justify-between gap-3 text-xs text-zinc-600">
          <div>Confidence: {confidencePct}%</div>
          <div className="font-mono">Score: {signal.score}</div>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-100">
          <div
            className={`h-full ${confidenceBarClass}`}
            style={{ width: `${confidencePct}%` }}
          />
        </div>
      </div>

      <div className={metricsGridClassName}>
        <div>
          <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
            Range
          </div>
          <div
            className={`mt-1 font-mono text-sm ${getMetricTone(signal.range_ratio)}`}
          >
            {formatRatio(signal.range_ratio)}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
            Velocity
          </div>
          <div
            className={`mt-1 font-mono text-sm ${getMetricTone(signal.velocity_ratio)}`}
          >
            {formatRatio(signal.velocity_ratio)}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
            Volume
          </div>
          <div
            className={`mt-1 font-mono text-sm ${getMetricTone(signal.volume_ratio)}`}
          >
            {formatRatio(signal.volume_ratio)}
          </div>
        </div>
      </div>

      {warnings.length > 0 ? (
        <div
          className={`${warningSpacingClassName} space-y-1 text-sm text-red-600`}
        >
          {warnings.map((w) => (
            <div key={w} className="flex items-center gap-2">
              <span className="text-base leading-none">⚠</span>
              <span className="font-medium">{w}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export type { VolatilitySignal, VolatilitySignalCardProps };
