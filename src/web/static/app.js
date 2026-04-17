import React, { useEffect, useMemo, useState } from "https://esm.sh/react@18.3.1";
import { createRoot } from "https://esm.sh/react-dom@18.3.1/client";
import htm from "https://esm.sh/htm@3.1.1";

const html = htm.bind(React.createElement);

function shortAddress(address) {
  if (!address || address.length < 10) {
    return address || "";
  }
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function formatChain(chainId) {
  if (!chainId) {
    return "Unknown";
  }
  const known = {
    "0x1": "Ethereum Mainnet",
    "0xaa36a7": "Sepolia",
    "0xa4b1": "Arbitrum One",
    "0x89": "Polygon",
    "0x38": "BNB Chain",
  };
  return known[chainId] || `Chain ${chainId}`;
}

function Counter({ to, suffix = "", duration = 900 }) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let mounted = true;
    const start = performance.now();

    function step(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(to * eased);

      if (mounted) {
        setValue(next);
      }

      if (progress < 1) {
        requestAnimationFrame(step);
      }
    }

    requestAnimationFrame(step);

    return () => {
      mounted = false;
    };
  }, [to, duration]);

  return html`<span>${value}${suffix}</span>`;
}

function WalletConnect() {
  const [account, setAccount] = useState("");
  const [chainId, setChainId] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState("");

  const hasProvider = typeof window !== "undefined" && typeof window.ethereum !== "undefined";

  useEffect(() => {
    if (!hasProvider) {
      return;
    }

    const ethereum = window.ethereum;

    async function prime() {
      try {
        const accounts = await ethereum.request({ method: "eth_accounts" });
        const currentChain = await ethereum.request({ method: "eth_chainId" });
        setChainId(currentChain || "");
        if (accounts && accounts.length > 0) {
          setAccount(accounts[0]);
        }
      } catch (err) {
        setError(err?.message || "Could not read wallet state.");
      }
    }

    function handleAccountsChanged(accounts) {
      setAccount(accounts?.[0] || "");
    }

    function handleChainChanged(newChain) {
      setChainId(newChain || "");
    }

    prime();
    ethereum.on("accountsChanged", handleAccountsChanged);
    ethereum.on("chainChanged", handleChainChanged);

    return () => {
      ethereum.removeListener("accountsChanged", handleAccountsChanged);
      ethereum.removeListener("chainChanged", handleChainChanged);
    };
  }, [hasProvider]);

  async function connectWallet() {
    if (!hasProvider) {
      setError("No Ethereum wallet found. Install MetaMask or a compatible wallet.");
      return;
    }

    setConnecting(true);
    setError("");

    try {
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      const currentChain = await window.ethereum.request({ method: "eth_chainId" });
      setAccount(accounts?.[0] || "");
      setChainId(currentChain || "");
    } catch (err) {
      setError(err?.message || "Wallet connection failed.");
    } finally {
      setConnecting(false);
    }
  }

  async function copyAddress() {
    if (!account) {
      return;
    }
    try {
      await navigator.clipboard.writeText(account);
      setError("");
    } catch (err) {
      setError("Could not copy wallet address.");
    }
  }

  const statusText = useMemo(() => {
    if (error) {
      return error;
    }
    if (account) {
      return chainId ? `Connected on ${formatChain(chainId)}` : "Wallet connected";
    }
    if (!hasProvider) {
      return "Wallet provider not detected";
    }
    return "Connect wallet for testnet demo";
  }, [account, chainId, error, hasProvider]);

  return html`
    <div className="wallet-wrap">
      <div className="wallet-controls">
        <button
          className=${`wallet-btn ${account ? "connected" : ""}`}
          onClick=${connectWallet}
          disabled=${connecting}
        >
          ${connecting ? "Connecting..." : account ? shortAddress(account) : "Connect Wallet"}
        </button>
        ${account
          ? html`<button className="wallet-copy-btn" onClick=${copyAddress}>Copy</button>`
          : null}
      </div>
      <p className="wallet-status">${statusText}</p>
    </div>
  `;
}

function App() {
  const strategyCards = [
    {
      mode: "Mode 01",
      title: "Momentum Flip",
      text:
        "Uses trend and reversal context from EMA, RSI, MACD, ADX, ATR, and volume to rotate between continuation and pullback entries.",
      points: [
        "Catches impulse expansions quickly",
        "Exit logic tied to momentum decay",
        "TP/SL width adapts to volatility",
      ],
    },
    {
      mode: "Mode 02",
      title: "Funding-Rate Arb",
      text:
        "Targets carry opportunities from funding dislocations while minimizing directional drift through hedging-aware sizing rules.",
      points: [
        "Harvests funding skew with discipline",
        "Leverage bounded by hard cap",
        "Skips low-liquidity windows",
      ],
    },
    {
      mode: "Mode 03",
      title: "Vault Copy-Trader",
      text:
        "Mirrors selected vault behaviors with confidence weighting, slippage checks, and defensive fallbacks during anomalies.",
      points: [
        "Filters low-quality vault signals",
        "Confidence-weighted allocations",
        "Fast fail-safe safety exits",
      ],
    },
  ];

  const architecture = [
    {
      title: "Market Intake",
      text:
        "Ingests Hyperliquid testnet account + market data, including open positions, realized/unrealized PnL, and context required for safe decisioning.",
    },
    {
      title: "Indicator Engine",
      text:
        "Computes EMA, RSI, MACD, ATR, Bollinger Bands, ADX, OBV, and VWAP locally to minimize external indicator dependencies.",
    },
    {
      title: "Elsa AI Reasoning",
      text:
        "Builds structured prompts and receives machine-readable actions with size, order type, TP/SL, and rationale fields.",
    },
    {
      title: "Risk Firewall",
      text:
        "Applies deterministic risk checks before every order: max leverage, total exposure, position caps, daily breaker, and mandatory stop-loss.",
    },
    {
      title: "Execution + Audit",
      text:
        "Executes entries/exits on Hyperliquid and writes entries to diary/log endpoints for transparent judge-facing observability.",
    },
  ];

  const riskItems = [
    ["Max position size", "Each position is bounded so one signal cannot dominate risk."],
    ["Force-close threshold", "Auto-closes if loss breaches configured tolerance."],
    ["Leverage ceiling", "Prevents over-extension even when AI suggests aggressive sizing."],
    ["Total exposure cap", "Portfolio-wide risk budget enforced across all assets."],
    ["Daily circuit breaker", "Disables new risk-taking when day drawdown reaches limit."],
    ["Mandatory stop-loss", "If missing in model output, SL is attached automatically."],
  ];

  const proofPoints = [
    ["AI + deterministic risk", "Model decisions are always filtered by hard safety logic before execution."],
    ["Camera-verifiable SL", "The stop-loss trigger can be demonstrated live, with matching diary timestamps."],
    ["Multi-strategy architecture", "Momentum, funding arb, and vault copy-trading operate in one framework."],
    ["Built-in observability", "Every decision and order outcome is auditable from lightweight endpoints."],
  ];

  useEffect(() => {
    const nodes = document.querySelectorAll(".reveal");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );

    nodes.forEach((node) => observer.observe(node));

    return () => {
      observer.disconnect();
    };
  }, []);

  return html`
    <div className="page">
      <div className="grid-overlay" aria-hidden="true"></div>
      <div className="orb orb-a" aria-hidden="true"></div>
      <div className="orb orb-b" aria-hidden="true"></div>
      <div className="orb orb-c" aria-hidden="true"></div>

      <header className="top-nav">
        <a className="brand" href="#home">HYPERION AI / HYPERLIQUID TESTNET</a>
        <nav className="nav-links">
          <a href="#mission">Mission</a>
          <a href="#strategy">Strategy</a>
          <a href="#architecture">Architecture</a>
          <a href="#proof">Edge</a>
          <a href="#risk">Risk</a>
          <a href="#demo">Demo</a>
        </nav>
        <${WalletConnect} />
      </header>

      <main id="home" className="container">
        <section className="hero section reveal">
          <div>
            <p className="eyebrow">Elsa AI Hackathon Submission</p>
            <h1>
              Hyperion AI <br />
              <span className="title-accent">Autonomous Perp Agent with On-Camera Risk Proof</span>
            </h1>
            <p className="lead">
              Hyperion AI is a decision-first trading agent for Hyperliquid testnet that combines Elsa AI market reasoning,
              deterministic risk enforcement, and transparent execution logs to deliver autonomous behavior judges can verify live.
            </p>
            <div className="hero-ribbon">Live testnet execution | Mandatory stop-loss | Strategy mode switching</div>
            <div className="cta-row">
              <a className="btn primary" href="#demo">Run Judge Demo Flow</a>
              <a className="btn" href="#architecture">Inspect Execution Stack</a>
            </div>
            <ul className="bullet-list">
              <li>Three strategy modes: momentum flip, funding-rate arb, vault copy-trader</li>
              <li>Risk firewall overrides unsafe model outputs in real time</li>
              <li>Diary and logs expose rationale, order intent, and safety actions</li>
            </ul>
          </div>

          <aside className="hero-panel">
            <h3>Live Ops Snapshot</h3>
            <div className="stats">
              <article className="stat">
                <p className="stat-label">Markets</p>
                <p className="stat-value"><${Counter} to=${229} /></p>
              </article>
              <article className="stat">
                <p className="stat-label">Risk Guards</p>
                <p className="stat-value"><${Counter} to=${8} /></p>
              </article>
              <article className="stat">
                <p className="stat-label">Strategy Modes</p>
                <p className="stat-value"><${Counter} to=${3} /></p>
              </article>
              <article className="stat">
                <p className="stat-label">Loop Target</p>
                <p className="stat-value">&lt; 250ms</p>
              </article>
            </div>
            <div className="mini-badges">
              <span>Autonomous</span>
              <span>Explainable</span>
              <span>Risk-Aware</span>
            </div>
            <div className="terminal" role="img" aria-label="Simulated terminal output for autonomous trading loop">
              <p>[BOOT] Hyperion AI online on Hyperliquid testnet</p>
              <p>[MODE] momentum_flip with risk-envelope fallback</p>
              <p>[RISK] mandatory SL attached to all entries</p>
              <p>[AGENT] BUY BTC 4.2% alloc | TP 1.8% | SL 0.9%</p>
              <p>[DIARY] trade_id=0187 status=filled</p>
            </div>
          </aside>
        </section>

        <section id="mission" className="section reveal">
          <div className="section-head">
            <p className="eyebrow">Project Mission</p>
            <h2>Autonomy with guardrails, transparency, and demo-grade reliability</h2>
          </div>
          <div className="cards three">
            <article className="card">
              <h3>Decisioning with accountability</h3>
              <p>
                The model can reason over indicators and portfolio context, but every order is filtered through
                deterministic safety checks before it can hit the market.
              </p>
            </article>
            <article className="card">
              <h3>Institutional risk behavior</h3>
              <p>
                Exposure, leverage, position size, and daily drawdown constraints are codified in the engine,
                ensuring behavior remains bounded under high-volatility conditions.
              </p>
            </article>
            <article className="card">
              <h3>Judge-friendly observability</h3>
              <p>
                Diary and log streams reveal model outputs, order intent, and safety actions in real time,
                so judges can inspect exact behavior during Q and A without guessing.
              </p>
            </article>
          </div>
        </section>

        <section id="strategy" className="section reveal">
          <div className="section-head">
            <p className="eyebrow">Strategy Layer</p>
            <h2>Three alpha modes, one risk envelope</h2>
          </div>
          <div className="cards three">
            ${strategyCards.map(
              (card) => html`
                <article className="card strategy-card">
                  <p className="tag">${card.mode}</p>
                  <h3>${card.title}</h3>
                  <p>${card.text}</p>
                  <ul>
                    ${card.points.map((point) => html`<li>${point}</li>`) }
                  </ul>
                </article>
              `
            )}
          </div>
        </section>

        <section id="proof" className="section reveal">
          <div className="section-head">
            <p className="eyebrow">Competitive Edge</p>
            <h2>Why Hyperion AI stands out</h2>
          </div>
          <div className="cards two proof-grid">
            ${proofPoints.map(
              ([title, text]) => html`
                <article className="card proof-card">
                  <h3>${title}</h3>
                  <p>${text}</p>
                </article>
              `
            )}
          </div>
        </section>

        <section id="architecture" className="section reveal">
          <div className="section-head">
            <p className="eyebrow">Architecture</p>
            <h2>From market signal to protected execution</h2>
          </div>
          <div className="pipeline">
            ${architecture.map(
              (step, idx) => html`
                <article className="pipe-step">
                  <div className="pipe-index">${String(idx + 1).padStart(2, "0")}</div>
                  <div>
                    <h3>${step.title}</h3>
                    <p>${step.text}</p>
                  </div>
                </article>
              `
            )}
          </div>
        </section>

        <section id="risk" className="section reveal">
          <div className="section-head">
            <p className="eyebrow">Risk Engine</p>
            <h2>Hard constraints that protect against bad prompts and bad market regimes</h2>
          </div>
          <div className="risk-grid">
            ${riskItems.map(
              ([title, text]) => html`
                <article className="risk-item">
                  <h3>${title}</h3>
                  <p>${text}</p>
                </article>
              `
            )}
          </div>
        </section>

        <section id="demo" className="section reveal">
          <div className="demo-board">
            <div className="section-head">
              <p className="eyebrow">Camera Demo Script</p>
              <h2>Show stop-loss firing live in front of judges</h2>
            </div>
            <ol className="demo-flow">
              <li>
                <h3>Initialize testnet session</h3>
                <p>Show selected strategy mode, connected wallet, and active guardrails before opening risk.</p>
              </li>
              <li>
                <h3>Trigger controlled adverse movement</h3>
                <p>Use a reduced threshold scenario to reach the SL boundary quickly and visibly.</p>
              </li>
              <li>
                <h3>Capture automatic stop-loss event</h3>
                <p>Display force-close sequence in terminal and /diary update with matching timestamp.</p>
              </li>
              <li>
                <h3>Verify post-event safety state</h3>
                <p>Confirm reduced exposure, no panic re-entry, and stable risk posture after event.</p>
              </li>
            </ol>
          </div>
        </section>

        <section className="section reveal">
          <div className="section-head">
            <p className="eyebrow">Build Notes</p>
            <h2>Judge-facing implementation signals</h2>
          </div>
          <div className="cards two build-grid">
            <article className="card">
              <h3>Structured Elsa AI contract</h3>
              <p>
                Model outputs use a strict schema for action, position size, order type, tp/sl, and rationale.
                Invalid responses are sanitized before they can reach order execution.
              </p>
              <code>{"action":"buy","allocation_usd":120,"tp_price":...,"sl_price":...}</code>
            </article>
            <article className="card">
              <h3>Live observability for trust</h3>
              <p>
                Every decision and order side effect is inspectable through lightweight endpoints
                to make behavior explainable during demos and post-run analysis.
              </p>
              <code>GET /diary | GET /logs</code>
            </article>
          </div>
        </section>
      </main>

      <footer className="footer container">
        Hyperion AI | Elsa AI Hackathon | Hyperliquid Testnet Perp Agent | React Frontend + Wallet Connect
      </footer>
    </div>
  `;
}

const root = createRoot(document.getElementById("root"));
root.render(html`<${App} />`);
