<div align="center">

# WebPulse

**A predictive, network-aware web application that anticipates connectivity degradation and adapts its own behaviour before users feel it.**

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

Built by **Team SpectoV** for **SNH: Build. Break. Innovate.** | Track: Web Development | Project ID: `SNH-WD-04`

</div>

---

## Table of Contents
- [Problem](#problem)
- [Solution](#solution)
- [Features](#features)
- [Architecture](#architecture)
- [How It Works](#how-it-works)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [API Reference](#api-reference)
- [Project Structure](#project-structure)
- [Demo Walkthrough](#demo-walkthrough)
- [Roadmap](#roadmap)
- [Author](#author)
- [License](#license)

## Problem

Web applications traditionally **react** to network conditions: the network becomes slow, and the application responds slowly. Users on unstable connections face lag, failed requests and lost work.

## Solution

WebPulse **anticipates** network degradation. It continuously measures the connection, estimates the short-term risk of degradation, and restructures its own operation (request priority, synchronization frequency, media quality and resource usage) *before* the connection becomes unusable.

## Features

| Capability | What WebPulse does |
|---|---|
| **Network monitoring** | Measures latency, jitter, packet loss and download throughput in real time using lightweight probes to its own backend. |
| **Connectivity prediction** | Converts measurements into a 0 to 100 risk score and a `stable` / `warning` / `critical` status with a predicted time window. |
| **Proactive resource management** | Reduces non-essential downloads on weak connections (smaller throughput tests on moderate networks, none on poor ones). |
| **Adaptive synchronization** | Chooses a sync interval, resource mode (`full` / `reduced` / `minimal`) and media quality (`high` / `medium` / `low`) from current conditions. |
| **API priority queue** | Runs critical requests ahead of low-priority ones, with a configurable concurrency limit and a built-in priority-order test. |
| **Offline support** | Saves recent network history locally and uses a service worker to cache the app shell in production builds. |
| **Live dashboard** | Real-time metrics, prediction details, activity charts and light/dark themes. |

## Architecture

```mermaid
flowchart LR
    subgraph Browser["Browser (React + TypeScript)"]
        UI[Dashboard UI]
        MON[Network Monitor]
        PRED[Prediction Engine]
        ADAPT[Adaptive Engine]
        QUEUE[API Priority Queue]
        STORE[(Local Storage)]
        SW[Service Worker]
    end

    subgraph Server["Backend (Node.js + Express)"]
        PROBE["/api/probe"]
        DL["/api/download-test"]
        HEALTH["/api/health"]
    end

    MON -->|latency probe: high priority| QUEUE
    MON -->|throughput test: low priority| QUEUE
    QUEUE --> PROBE
    QUEUE --> DL
    MON --> PRED
    MON --> ADAPT
    PRED --> UI
    ADAPT --> UI
    MON --> STORE
    SW -.caches app shell.-> UI
```

## How It Works

1. **Measure:** the monitor sends a latency probe (high priority) and, when conditions allow, a download test (low priority). It derives latency, jitter, packet loss and throughput.
2. **Predict:** a transparent, rule-based engine scores the measurements into a risk value from 0 to 100.
3. **Adapt:** the adaptive engine selects resource mode, sync interval and media quality for the current network quality.
4. **Persist:** recent measurements are stored locally, and a service worker caches the app shell for offline loading.

### Prediction rules

| Signal | Condition | Risk added |
|---|---|---|
| Latency | > 100 ms / > 200 ms | +15 / +30 |
| Jitter | > 25 ms / > 50 ms | +12 / +25 |
| Packet loss | > 2% / > 10% | +15 / +30 |
| Throughput | Drops below 60% of the reading two samples earlier | +20 |
| Offline | Connection unavailable | Risk set to 100 |

| Risk score | Status | Predicted window |
|---|---|---|
| 0 to 29 | Stable | None |
| 30 to 59 | Warning | Degradation likely within about 15 seconds |
| 60 to 100 | Critical | Degradation likely within about 5 seconds |

Every prediction lists the exact reasons behind it, which keeps decisions explainable.

### Adaptive policy

| Quality | Triggers (any) | Resource mode | Sync interval | Media quality |
|---|---|---|---|---|
| Good | None of the below | full | 3 s | high |
| Moderate | Latency > 100 ms, throughput < 5 Mbps, jitter > 30 ms, or packet loss > 2% | reduced | 7 s | medium |
| Poor | Offline, latency > 200 ms, throughput < 1 Mbps, or packet loss > 10% | minimal | 15 s | low |

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4, Recharts, Lucide React
- **Backend:** Node.js, Express 5
- **Offline / PWA:** Service Worker, Local Storage
- **Tooling:** Oxlint, TypeScript compiler

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) 20.19 or newer (LTS recommended)
- npm (included with Node.js)

### Installation

```bash
git clone https://github.com/<your-username>/webpulse.git
cd webpulse
npm install
```

### Run locally

WebPulse needs two processes. Start the backend first.

**Terminal 1: backend (http://localhost:3001)**
```bash
npm run server
```

**Terminal 2: frontend (http://localhost:5173)**
```bash
npm run dev
```

Open <http://localhost:5173> in Chrome. To verify the backend, open <http://localhost:3001/api/health>.

> **Windows PowerShell:** if you see "running scripts is disabled", run
> `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned` once, or use Command Prompt.

### Available scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run server` | Start the Express backend |
| `npm run build` | Type-check and create a production build in `dist/` |
| `npm run preview` | Preview the production build |
| `npm run lint` | Lint the code with Oxlint |

> The service worker is only registered in production builds. Use `npm run build` and `npm run preview` to test offline caching.

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Service status check. Returns `status`, `service` and `timestamp`. |
| `GET` | `/api/probe` | Minimal, uncached response used to measure latency and detect failures. |
| `GET` | `/api/download-test?size=<bytes>` | Returns a payload for throughput measurement. Size is clamped between 1 KB and 5 MB. |

During development, Vite proxies `/api` requests to `http://localhost:3001` (see `vite.config.ts`).

## Project Structure

```
webpulse/
├── server/
│   └── index.js                # Express backend (health, probe, download-test)
├── src/
│   ├── services/
│   │   ├── networkMonitor.ts   # Latency, jitter, packet loss, throughput
│   │   ├── predictionEngine.ts # Risk scoring and status prediction
│   │   ├── adaptiveEngine.ts   # Resource mode, sync interval, media quality
│   │   ├── apiPriority.ts      # Priority request queue
│   │   └── offlineStorage.ts   # Local persistence of network history
│   ├── App.tsx                 # Dashboard UI
│   └── main.tsx                # Entry point and service worker registration
├── public/
│   └── sw.js                   # Service worker (app-shell caching)
└── vite.config.ts              # Vite config with API proxy
```

## Demo Walkthrough

1. Open the dashboard and watch the live metrics (latency, throughput, jitter, packet loss).
2. Degrade the connection, for example with Chrome DevTools → Network → throttling, or by going offline.
3. Watch the prediction card change from *stable* to *warning* or *critical*, with the reasons listed.
4. Observe the adaptive recommendations change (resource mode, sync interval, media quality).
5. Run the **API Priority Queue Test** to confirm high-priority requests run before low-priority ones.

<!-- Add screenshots here:
![Dashboard](docs/screenshots/dashboard.png)
-->

## Roadmap

- [ ] Offline connectivity recovery and request replay
- [ ] Learning-based prediction model trained on collected history
- [ ] Automated tests and CI pipeline
- [ ] Configurable thresholds from the UI

## Author

**Vishal B S**, Team SpectoV
B.Tech Computer Science, MVJ College of Engineering, Bengaluru

## License

Distributed under the MIT License. See [`LICENSE`](LICENSE) for details.