# Hyperion AI

Hyperion AI is an autonomous perpetual futures trading agent for Hyperliquid, built for the Elsa AI hackathon, with model-driven decisioning and hard-coded risk controls that can be demonstrated live (including stop-loss firing on camera).

## TL;DR

- Executes strategy-driven perp trades on Hyperliquid (including HIP-3 style assets)
- Uses LLM reasoning for buy/sell/hold + sizing + TP/SL + rationale
- Enforces deterministic safety checks in code (not prompt-only)
- Exposes observability endpoints for diary and request logs
- Ships with a React landing page and top-right wallet connect UX for demos

## Why Hyperion AI

Most hackathon trading bots are either:

1. Autonomous but weak on risk enforcement
2. Safe but mostly rule-based with little intelligence

Hyperion AI combines both:

- AI for market interpretation and tactical decisions
- Deterministic risk firewall for execution safety

This gives you a system that can reason and adapt while still respecting strict constraints under volatility.

## Core Capabilities

### 1) Autonomous Decisioning

The agent processes multi-asset context and returns structured decisions:

- action: buy, sell, hold
- allocation_usd
- order_type: market or limit
- limit_price (when needed)
- tp_price / sl_price
- exit_plan and rationale

### 2) Multi-Strategy Modes

The current product narrative supports three strategy tracks:

- Momentum Flip
- Funding-Rate Arb
- Vault Copy-Trader

These modes share one execution/risk framework so they can be swapped without rewriting infrastructure.

### 3) Hard Risk Enforcement

Before execution, every trade passes through risk checks:

- Max position size (% of account)
- Max loss per position (force-close threshold)
- Max leverage cap
- Max total exposure
- Daily drawdown circuit breaker
- Max concurrent positions
- Minimum balance reserve
- Mandatory stop-loss injection if missing

### 4) Observability by Design

Every run produces machine-readable artifacts for audits and demos:

- trade diary entries
- LLM request logs
- order/position reconciliation events

## High-Level Architecture

1. Config load from `.env`
2. Runtime loop starts for configured assets/interval
3. Account state + market candles fetched from Hyperliquid
4. Local indicators computed (EMA, RSI, MACD, ATR, BBands, ADX, OBV, VWAP)
5. LLM receives structured context and returns strict JSON decisions
6. Risk manager validates/rejects/caps decisions
7. Orders executed and TP/SL attached
8. State reconciled against exchange truth
9. Diary/log endpoints updated for monitoring

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the conceptual subsystem map.

## Repository Layout

```text
.
├─ Dockerfile
├─ pyproject.toml
├─ .env.example
├─ docs/
│  └─ ARCHITECTURE.md
└─ src/
   ├─ main.py                    # Runtime loop + aiohttp API server
   ├─ config_loader.py           # Environment parsing and defaults
   ├─ risk_manager.py            # Deterministic risk guardrails
   ├─ agent/
   │  └─ decision_maker.py       # LLM orchestration and schema handling
   ├─ indicators/
   │  ├─ local_indicators.py     # Local TA calculations
   │  └─ taapi_client.py         # Legacy reference
   ├─ trading/
   │  └─ hyperliquid_api.py      # Exchange integration
   ├─ utils/
   │  ├─ formatting.py
   │  └─ prompt_utils.py
   └─ web/
      ├─ index.html              # React app shell
      └─ static/
         ├─ app.js               # React landing page (ESM)
         └─ styles.css           # Landing page styles
```

## Tech Stack

- Python 3.12+
- aiohttp (local API server)
- hyperliquid-python-sdk (exchange connectivity)
- anthropic SDK (LLM decisioning backend)
- React 18 via ESM browser imports (frontend landing page)

Note: The hackathon narrative is Elsa AI powered; the current backend connector is implemented via Anthropic SDK and can be adapted to a different LLM provider with minimal interface changes.

## Configuration

Copy `.env.example` to `.env` and fill values.

### Required

- `ANTHROPIC_API_KEY`
- `HYPERLIQUID_PRIVATE_KEY`
- `HYPERLIQUID_VAULT_ADDRESS`
- `ASSETS`
- `INTERVAL`

### Important Runtime Variables

| Variable | Example | Purpose |
|---|---|---|
| `ASSETS` | `"BTC ETH SOL OIL GOLD"` | Markets to evaluate each cycle |
| `INTERVAL` | `"5m"` | Decision loop cadence |
| `LLM_MODEL` | `"claude-sonnet-4-20250514"` | Primary model |
| `MAX_TOKENS` | `4096` | LLM output token cap |
| `ENABLE_TOOL_CALLING` | `false` | Toggle indicator tool calls in LLM loop |

### Risk Variables

| Variable | Default | Meaning |
|---|---:|---|
| `MAX_POSITION_PCT` | `20` | Max single position as % of account value |
| `MAX_LOSS_PER_POSITION_PCT` | `20` | Force-close threshold per position |
| `MAX_LEVERAGE` | `10` | Effective leverage ceiling |
| `MAX_TOTAL_EXPOSURE_PCT` | `80` | Total notional exposure cap |
| `DAILY_LOSS_CIRCUIT_BREAKER_PCT` | `25` | Stops new trades after daily drawdown breach |
| `MANDATORY_SL_PCT` | `5` | Auto stop-loss distance if none supplied |
| `MAX_CONCURRENT_POSITIONS` | `10` | Max number of open positions |
| `MIN_BALANCE_RESERVE_PCT` | `10` | Reserve floor below which no new trades are opened |

### Network/API Variables

| Variable | Default | Meaning |
|---|---|---|
| `HYPERLIQUID_NETWORK` | `mainnet` | Exchange network mode |
| `API_HOST` | `0.0.0.0` | HTTP API bind host |
| `API_PORT` / `APP_PORT` | `3000` | API bind port (`APP_PORT` takes precedence) |

## Setup and Run

### Option A: Local Python (recommended)

```bash
python -m venv .venv
.venv/Scripts/activate
pip install -e .
```

Create env file:

```bash
cp .env.example .env
```

Run with env-provided assets/interval:

```bash
python -m src.main
```

Or override from CLI:

```bash
python -m src.main --assets BTC ETH SOL xyz:GOLD xyz:TSLA --interval 5m
```

### Option B: Docker

```bash
docker build -t hyperion-ai .
docker run --rm -p 3000:3000 --env-file .env hyperion-ai
```

## Frontend (Landing Page)

You can view the polished React landing page in two ways:

### 1) Through the backend app

When `src.main` is running, root path `/` serves the landing page and `/static/*` serves assets.

### 2) Static frontend preview only

```bash
cd src/web
python -m http.server 5500
```

Open:

- `http://localhost:5500`

## Wallet Connect UX

The landing page includes a top-right wallet control that:

- detects `window.ethereum`
- connects via `eth_requestAccounts`
- displays connected address and chain
- supports copy address action

This is a frontend UX for demo/navigation; it does not currently sign or submit backend trades.

## Execution Flow (Step-by-Step)

1. Boot runtime and load exchange metadata
2. Read current account state and positions
3. Force-close positions that breach max loss threshold
4. Fetch candles/current price for each asset
5. Compute local indicators and prepare LLM context
6. Request structured decisions from LLM
7. Validate each proposal via risk manager
8. Adjust allocations/stop-loss when required
9. Execute approved orders and attach TP/SL
10. Reconcile local state with exchange truth
11. Write diary/log entries
12. Sleep for interval and repeat

## HTTP API

When running, local API exposes:

### `GET /diary`

- Default: returns JSON with recent entries
- Query parameters:
  - `limit` (default `200`)
  - `raw=1` to return JSONL text
  - `download=1` to trigger download response

### `GET /logs`

- Default: tail of `llm_requests.log`
- Query parameters:
  - `path` (default `llm_requests.log`)
  - `limit` (default `2000`, or `all` / `-1`)
  - `download=1`

## Hyperliquid Wallet Setup

1. Create/use a main wallet that holds funds
2. Create/use an agent/API signer wallet
3. In Hyperliquid settings, authorize signer wallet as API wallet
4. Put signer private key in `HYPERLIQUID_PRIVATE_KEY`
5. Put main wallet address in `HYPERLIQUID_VAULT_ADDRESS`

The agent signer can place trades on behalf of the main wallet but should not be used as a hot wallet for unrelated operations.

## Demo Playbook (Hackathon Friendly)

### Pre-demo checklist

- `.env` configured for testnet/mainnet as intended
- `ASSETS` and `INTERVAL` are conservative for live demo
- risk thresholds tuned to clearly show stop-loss behavior
- API endpoints reachable (`/diary`, `/logs`)
- landing page open and wallet connect visible

### Live demo sequence

1. Show landing page + wallet connect
2. Start runtime and confirm assets/interval
3. Show risk configuration and hard constraints
4. Trigger/observe an adverse move scenario
5. Show stop-loss/force-close event in logs and diary
6. Show post-event stable state and no runaway exposure

## Troubleshooting

### Blank landing page

- Hard refresh browser (`Ctrl+F5`)
- Verify `src/web/static/app.js` and `src/web/static/styles.css` return `200`
- Check browser console for ESM import/network errors

### Missing wallet provider

- Install MetaMask or compatible provider
- Ensure browser has wallet extension enabled on the page

### Agent exits with missing env var

- Confirm required keys in `.env`
- Ensure `.env` is in project root

### No trades placed

- Check circuit breaker and reserve constraints
- Check allocation after risk caps
- Inspect `/logs` for LLM output and risk rejection reasons

## Security Notes

- Never commit real private keys
- Use dedicated signer wallet for the bot
- Prefer testnet and small size before any real deployment
- Keep leverage/exposure limits conservative by default

## Disclaimer

This project is experimental software for research and hackathon demonstration purposes. Trading is risky, and losses can exceed expectations. Use at your own risk.
