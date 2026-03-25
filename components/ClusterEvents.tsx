"use client";

import React, { useEffect, useMemo, useState } from "react";
import { getRecentClusterEvents, type ClusterEvent } from "@/lib/api";

function formatTimestamp(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString();
}

export default function ClusterEvents() {
  const [events, setEvents] = useState<ClusterEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchEvents() {
      try {
        setError(null);
        const data = await getRecentClusterEvents();
        if (cancelled) return;
        setEvents(data);
        setLastUpdatedAt(new Date());
      } catch (e) {
        if (cancelled) return;
        setError(
          e instanceof Error ? e.message : "Failed to fetch cluster events",
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchEvents();
    const id = window.setInterval(fetchEvents, 30_000);

    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, []);

  const dedupedEvents = useMemo(() => {
    const passthroughTypes = new Set<string>([
      "ATM_STRIKE_SHIFT",
      "PUT_WALL_SHIFT",
      "CALL_WALL_SHIFT",
    ]);

    const passthrough: ClusterEvent[] = [];
    const oldestByKey = new Map<string, ClusterEvent>();

    for (const e of events) {
      if (passthroughTypes.has(e.event_type)) {
        passthrough.push(e);
        continue;
      }

      const change =
        typeof e.change_value === "string" || typeof e.change_value === "number"
          ? String(e.change_value)
          : JSON.stringify(e.change_value);
      const key = `${e.event_type ?? ""}::${change ?? ""}`;

      const existing = oldestByKey.get(key);
      if (!existing) {
        oldestByKey.set(key, e);
        continue;
      }

      const tExisting = new Date(existing.timestamp).getTime();
      const tNext = new Date(e.timestamp).getTime();
      if (tNext < tExisting) {
        oldestByKey.set(key, e);
      }
    }

    return [...passthrough, ...oldestByKey.values()].sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );
  }, [events]);

  const lastUpdateText = useMemo(() => {
    if (!lastUpdatedAt) return "-";
    return lastUpdatedAt.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
  }, [lastUpdatedAt]);

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <div className="text-sm font-medium text-zinc-900">Cluster Events</div>
        <div className="text-xs text-zinc-500">
          Last update: {lastUpdateText}
        </div>
      </div>

      {error ? (
        <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="py-2 pr-4">Time</th>
              <th className="py-2 pr-4">Event Type</th>
              <th className="py-2 pr-4">Strike</th>
              <th className="py-2 pr-4">Distance</th>
              <th className="py-2 pr-4">Change Value</th>
              <th className="py-2 pr-2">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {dedupedEvents.length === 0 ? (
              <tr>
                <td className="py-3 text-zinc-500" colSpan={6}>
                  {loading ? "Loading…" : "No recent events"}
                </td>
              </tr>
            ) : (
              dedupedEvents.map((e, idx) => (
                <tr key={`${e.timestamp}-${idx}`} className="text-zinc-900">
                  <td className="py-2 pr-4 whitespace-nowrap">
                    {formatTimestamp(e.timestamp)}
                  </td>
                  <td className="py-2 pr-4 whitespace-nowrap">
                    {e.event_type}
                  </td>
                  <td className="py-2 pr-4 whitespace-nowrap">{e.strike}</td>
                  <td className="py-2 pr-4 whitespace-nowrap text-zinc-700">
                    {typeof e.distance_from_spot === "number"
                      ? e.distance_from_spot.toFixed(1)
                      : "-"}
                  </td>
                  <td className="py-2 pr-4 whitespace-nowrap">
                    {e.change_value}
                  </td>
                  <td className="py-2 pr-2 max-w-130 truncate text-zinc-700">
                    {e.notes ?? ""}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
