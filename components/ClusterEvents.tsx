import React from "react";
import type { ClusterEvent } from "@/lib/api";

function formatTimestamp(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString();
}

export default function ClusterEvents({ events }: { events: ClusterEvent[] }) {
  const sorted = [...events].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  );

  console.log("EVENT");
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4">
      <div className="mb-3 text-sm font-medium text-zinc-900">
        Cluster Events
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="py-2 pr-4">Time</th>
              <th className="py-2 pr-4">Event Type</th>
              <th className="py-2 pr-4">Strike</th>
              <th className="py-2 pr-4">Change Value</th>
              <th className="py-2 pr-2">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {sorted.length === 0 ? (
              <tr>
                <td className="py-3 text-zinc-500" colSpan={5}>
                  No recent events
                </td>
              </tr>
            ) : (
              sorted.map((e, idx) => (
                <tr key={`${e.timestamp}-${idx}`} className="text-zinc-900">
                  <td className="py-2 pr-4 whitespace-nowrap">
                    {formatTimestamp(e.timestamp)}
                  </td>
                  <td className="py-2 pr-4 whitespace-nowrap">
                    {e.event_type}
                  </td>
                  <td className="py-2 pr-4 whitespace-nowrap">{e.strike}</td>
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
