# Trading Tool Frontend

Next.js (App Router) frontend for the trading dashboard.

## Real-Time Order Flow & Volatility Trading Dashboard

This frontend is a high-frequency trading interface designed to visualize market microstructure in real time, not just price.

It combines:

- Order book dynamics (5-level depth)
- Volatility state engine
- Trade readiness classification (AGGRESSIVE / CONFIRMED / STRONG)
- Liquidity behavior tracking (bid/ask shifts, absorption, pull, refill)

### Core Purpose

Most trading UIs show what happened.

This system is built to show:

> What is happening right now — and who is in control (buyers vs sellers).

### Key Features

#### 1. Volatility Signal Engine

- Real-time classification of market conditions:
  - LOW_VOLATILITY
  - TRADABLE
  - HIGH_VOLATILITY
  - FAKE_MOVE
  - EXHAUSTION
- Converts raw price, volume, and velocity into actionable states

#### 2. Trade Entry Classification

Instead of binary signals, the system provides contextual entries:

- AGGRESSIVE → early opportunity, higher noise
- CONFIRMED → balanced setup
- STRONG → high conviction, momentum aligned

#### 3. Order Book Intelligence

- Tracks bid/ask ladder changes over time
- Detects:
  - Bid stepping (buyers chasing price)
  - Ask weakening (resistance breaking)
  - Liquidity pull (potential traps)
  - Absorption (hidden large players)

#### 4. Liquidity Heatmap (WIP / Planned)

- Price vs time visualization of order book pressure
- Highlights where liquidity is:
  - Holding
  - Getting consumed
  - Disappearing

#### 5. Real-Time Signal Panel

Designed for sub-second decision making:

- Direction (↑ / ↓ / →)
- Entry type
- Confidence score
- Transition states
- Risk flags (fake move, exhaustion)

### Design Philosophy

This is not a charting tool.

This is a:

> Decision interface for short-term trading

- Minimal latency
- Maximum signal clarity
- No unnecessary indicators
- Built for reaction, not analysis

### Data Source Constraints

Due to API limitations (5-level depth, no tick-level trades):

- Aggression is inferred via liquidity changes, not direct trade flow
- Emphasis is on behavior over time, not static snapshots

### Intended Use

- Scalping / intraday trading
- Understanding breakout vs reversal at key levels (VWAP, support/resistance)
- Studying market microstructure in real time

### Warning

This tool exposes raw market behavior.

It does not guarantee profitable trades.

Improper use (over-leverage, no risk control) will still lead to losses.

### Status

Active development.

Core signal engine live.

Order flow visualization in progress.

## Requirements

- Node.js + npm

## Running locally

```bash
npm install
npm run dev
```

The dev server runs on:

- `http://localhost:3001`

Production:

```bash
npm run build
npm run start
```

## Main screen

- Dashboard route: `/dashboard`

Layout:

- Main column (left): `LiquidityHeatmap`, then `ClusterEvents`
- Right-side sticky aside (xl+): `VolatilityCard` (aside) + `TradingDashboard` (aside)

## Screenshots

![Dashboard screenshot 1](screenshots/Screenshot%202026-03-25%20at%205.26.29%E2%80%AFPM.png)

![Dashboard screenshot 2](screenshots/Screenshot%202026-03-25%20at%205.26.46%E2%80%AFPM.png)

## Key UI components

### Volatility engine

- `components/VolatilityCard.tsx`
  - Polls `GET /api/volatility/latest` every 1s using the shared `api` client (`@/lib/api`)
  - Shows minimal loading/error states
  - Renders `VolatilitySignalCard`

- `components/VolatilitySignalCard.tsx`
  - Decision-first card UI
  - Supports `variant="default" | "aside"`
  - Uses `entry_type` to classify entries and show a color badge:
    - `AGGRESSIVE` -> `bg-yellow-500`
    - `CONFIRMED` -> `bg-blue-500`
    - `STRONG` -> `bg-green-600`
    - `NONE` -> `bg-gray-500`

API:

- `GET /api/volatility/latest`

### Trading dashboard (right aside)

- `components/TradingDashboard.tsx`
  - Supports `variant="default" | "aside"`
  - Supports `showMicrostructure?: boolean` (default: hidden in `aside`)
  - NIFTY futures value is displayed inside **STRUCTURAL CONTEXT** (not a separate card)
  - `Last update` is displayed in the top-right of **STRUCTURAL CONTEXT**
  - Recent signals are rendered as a simple fixed-layout table
  - Trade readiness card shows:
    - State transition
    - Transition strength
    - Score + Action

API:

- `GET /api/trading-dashboard/latest`

### Cluster events

- `components/ClusterEvents.tsx`
  - Fetches cluster events periodically
  - Filters duplicates using `(event_type, change_value)`
  - For duplicates, keeps the **oldest** event per key (based on `timestamp`)
  - For these event types, **no de-dup is applied** (all events are shown):
    - `ATM_STRIKE_SHIFT`
    - `PUT_WALL_SHIFT`
    - `CALL_WALL_SHIFT`

API:

- `getRecentClusterEvents()` in `@/lib/api`

## Scripts

- `npm run dev` (runs on port 3001)
- `npm run build`
- `npm run start` (runs on port 3001)
- `npm run lint`
