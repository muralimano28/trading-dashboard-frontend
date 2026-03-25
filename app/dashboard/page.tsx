"use client";

// import React, { useEffect, useMemo, useState } from "react";
import ClusterEvents from "@/components/ClusterEvents";
import LiquidityHeatmap from "@/components/LiquidityHeatmap";
import TradingDashboard from "@/components/TradingDashboard";
import VolatilityCard from "@/components/VolatilityCard";
// import {
//   getATMHistory,
//   getLatestMarketContext,
//   type ATMStrikeMetricPoint,
//   type MarketContextLatest,
// } from "@/lib/api";

// type FetchState = {
//   marketContext: MarketContextLatest | null;
//   atmHistory: ATMStrikeMetricPoint[];
//   lastFetchedAt: number | null;
// };

// const POLL_MS = 30_000;

export default function DashboardPage() {
  // const [state, setState] = useState<FetchState>({
  //   marketContext: null,
  //   atmHistory: [],
  //   lastFetchedAt: null,
  // });

  // const [loading, setLoading] = useState(true);
  // const [error, setError] = useState<string | null>(null);

  // useEffect(() => {
  //   let cancelled = false;

  //   async function fetchAll() {
  //     try {
  //       setError(null);
  //       const [marketContext, atmHistory] = await Promise.all([
  //         getLatestMarketContext(),
  //         getATMHistory(),
  //       ]);

  //       if (cancelled) return;

  //       setState({
  //         marketContext,
  //         atmHistory,
  //         lastFetchedAt: Date.now(),
  //       });
  //     } catch (e) {
  //       if (cancelled) return;
  //       const msg =
  //         e instanceof Error ? e.message : "Failed to fetch dashboard data";
  //       setError(msg);
  //     } finally {
  //       if (!cancelled) setLoading(false);
  //     }
  //   }

  //   fetchAll();
  //   const id = window.setInterval(fetchAll, POLL_MS);

  //   return () => {
  //     cancelled = true;
  //     window.clearInterval(id);
  //   };
  // }, []);

  // const headerSubtitle = useMemo(() => {
  //   if (loading) return "Loading…";
  //   if (error) return "Live feed paused (error)";
  //   if (!state.lastFetchedAt) return "-";
  //   return `Updated ${new Date(state.lastFetchedAt).toLocaleTimeString()}`;
  // }, [loading, error, state.lastFetchedAt]);

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <div className="mx-auto w-full px-4 py-6">
        {/* <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              NIFTY Options Dashboard
            </h1>
            <div className="mt-1 text-sm text-zinc-600">{headerSubtitle}</div>
          </div>
          <div className="text-xs text-zinc-600">
            Polling every {POLL_MS / 1000}s
          </div>
        </div>
        {error ? (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        ) : null} */}

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
          <div className="space-y-4">
            {/* <section>
              <div className="space-y-3 lg:hidden">
                <DealerRegimeIndicator />
                <ATMMicrostructureLadder />
              </div>
            </section>

            <section>
              <MarketOverview data={state.marketContext} />
            </section>

            <section>
              <ATMActivity data={state.marketContext} />
            </section>

            <section>
              <OIChart points={state.atmHistory} />
            </section>

            <section>
              <WallLevels data={state.marketContext} />
            </section> */}

            {/* <section>
              <GammaProfileChart />
            </section> */}

            <section>
              <LiquidityHeatmap
                initialDate={new Date().toISOString().slice(0, 10)}
              />
            </section>

            <section>
              <ClusterEvents />
            </section>
          </div>

          <aside className="xl:block">
            <div className="xl:sticky xl:top-4">
              <div className="space-y-4">
                <VolatilityCard variant="aside" />
                <TradingDashboard variant="aside" />
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
