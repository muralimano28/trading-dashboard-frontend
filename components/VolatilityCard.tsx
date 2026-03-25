"use client";

import React, { useEffect, useState } from "react";
import VolatilitySignalCard, {
  type VolatilitySignal,
} from "@/components/VolatilitySignalCard";
import { api } from "@/lib/api";

type VolatilityCardProps = {
  variant?: "default" | "aside";
};

export default function VolatilityCard({
  variant = "default",
}: VolatilityCardProps) {
  const [signal, setSignal] = useState<VolatilitySignal | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const containerClassName =
    variant === "aside"
      ? "rounded-2xl bg-white p-3 shadow-md"
      : "rounded-2xl bg-white p-4 shadow-md";

  useEffect(() => {
    let cancelled = false;

    const fetchData = async () => {
      try {
        setError(null);

        const res = await api.get<VolatilitySignal>("/api/volatility/latest");
        const data = res.data;

        if (!cancelled) {
          setSignal(data);
          setLoading(false);
        }
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Unable to fetch signal");
        setLoading(false);
      }
    };

    fetchData();
    const interval = window.setInterval(fetchData, 1000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, []);

  if (loading) {
    return (
      <div className={containerClassName}>
        <div className="text-sm text-zinc-500">Loading signal...</div>
      </div>
    );
  }

  if (error || !signal) {
    return (
      <div className={containerClassName}>
        <div className="text-sm font-medium text-red-600">
          Unable to fetch signal
        </div>
        {error ? (
          <div className="mt-1 text-xs text-zinc-500">{error}</div>
        ) : null}
      </div>
    );
  }

  return <VolatilitySignalCard signal={signal} variant={variant} />;
}
