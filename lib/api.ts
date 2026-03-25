import axios from "axios";

const baseURL = process.env.NEXT_PUBLIC_API_URL;

if (!baseURL) {
  throw new Error("Missing NEXT_PUBLIC_API_URL env var");
}

export const api = axios.create({
  baseURL,
});

export type MarketContextLatest = {
  id: number;
  timestamp: string;
  spot_price: number;
  atm_strike: number;
  max_call_oi_strike: number;
  max_put_oi_strike: number;
  max_combined_oi_strike?: number | null;
  max_combined_oi?: number | null;
  pcr: number;
  call_wall_oi: number;
  put_wall_oi: number;

  atm_call_oi: number;
  atm_put_oi: number;
  atm_call_volume: number;
  atm_put_volume: number;
  atm_volume_total: number;
};

export type ATMStrikeMetricPoint = {
  timestamp: string;
  strike: number;
  call_oi: number;
  put_oi: number;
  call_volume: number;
  put_volume: number;
};

export type ClusterEvent = {
  timestamp: string;
  event_type: string;
  strike: number;
  change_value: number;
  distance_from_spot?: number | null;
  notes?: string | null;
};

export async function getLatestMarketContext() {
  const res = await api.get<MarketContextLatest>("/api/market-context/latest");
  return res.data;
}

export async function getRecentClusterEvents() {
  const res = await api.get<ClusterEvent[]>("/api/cluster-events/recent");
  return res.data;
}

export async function getATMHistory() {
  const res = await api.get<ATMStrikeMetricPoint[]>(
    "/api/strike-metrics/atm-history",
  );
  return res.data;
}
