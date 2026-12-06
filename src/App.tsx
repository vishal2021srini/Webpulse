
import './App.css'
import {
  setMaxConcurrentRequests,
  testPriorityOrder,
  type PriorityTestStep,
} from './services/apiPriority'
import { predictNetwork } from './services/predictionEngine'
import { useEffect, useState } from 'react'
import { loadNetworkHistory, saveNetworkHistory } from './services/offlineStorage'
import { evaluateNetwork } from './services/adaptiveEngine'
import {
  Activity,
  Gauge,
  BrainCircuit,
  Radio,
  LayoutDashboard,
  Network,
  Settings,
  ShieldCheck,
  Zap,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  Database,
  Server,
  Signal,
  Sun,
  Moon,
} from 'lucide-react'

import {
  measureNetwork,
  type NetworkMetrics,
} from './services/networkMonitor'

function App() {
  // LIGHT / DARK THEME
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const savedTheme = localStorage.getItem('webpulse-theme')
    return savedTheme === 'light' ? 'light' : 'dark'
  })

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('webpulse-theme', theme)
  }, [theme])

  // Restore the latest saved measurements before the first render.
  const [history, setHistory] = useState<NetworkMetrics[]>(() => loadNetworkHistory())
  const [network, setNetwork] = useState<NetworkMetrics | null>(
    () => [...history].reverse().find((item) => item.online) ?? null
  )
  const [prediction, setPrediction] = useState<ReturnType<typeof predictNetwork> | null>(null)
  const [monitoring, setMonitoring] = useState(false)
  const [browserOnline, setBrowserOnline] = useState(
    () => typeof navigator !== 'undefined' ? navigator.onLine : true
  )
  const [backendReachable, setBackendReachable] = useState<boolean | null>(
    () => history.length > 0 ? history[history.length - 1].online : null
  )
  const [activeSection, setActiveSection] = useState('overview')
  const [adaptiveDecision, setAdaptiveDecision] = useState<ReturnType<typeof evaluateNetwork> | null>(null)

  const syncInterval = adaptiveDecision?.syncInterval ?? 3000

  useEffect(() => {
    const quality = adaptiveDecision?.quality ?? 'good'

    const limit =
      quality === 'poor' ? 1 :
      quality === 'moderate' ? 2 :
      3

    setMaxConcurrentRequests(limit)
  }, [adaptiveDecision?.quality])

  const [selectedMetric, setSelectedMetric] = useState<
    'latency' | 'throughput' | 'jitter' | 'packetLoss'
  >('latency')

  // API PRIORITY TEST
  const [priorityTestResult, setPriorityTestResult] = useState<PriorityTestStep[] | null>(null)
  const [priorityTestRunning, setPriorityTestRunning] = useState(false)

  const runPriorityTest = async () => {
    setPriorityTestRunning(true)
    setPriorityTestResult(null)

    try {
      const result = await testPriorityOrder()
      setPriorityTestResult(result)
    } catch (error) {
      console.error('Priority test failed:', error)
    } finally {
      setPriorityTestRunning(false)
    }
  }

  // Track browser connectivity separately from backend reachability.
  useEffect(() => {
    const handleOnline = () => setBrowserOnline(true)

    const handleOffline = () => {
      setBrowserOnline(false)
      setBackendReachable(false)
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  // AUTOMATIC NETWORK MONITORING
  useEffect(() => {
    let active = true
    let running = false
    let rerunRequested = false

    const updateNetwork = async () => {
      if (running) {
        rerunRequested = true
        return
      }

      running = true

      try {
        const result = await measureNetwork()

        if (active) {
          setBackendReachable(result.online)
          setHistory((previous) => [...previous, result].slice(-20))

          // Keep the last successful measurements visible if a probe fails.
          if (result.online) {
            setNetwork(result)
          }

          setPrediction(predictNetwork(result))
          setAdaptiveDecision(evaluateNetwork(result))
          setMonitoring(true)
        }
      } catch (error) {
        console.error('Network monitoring error:', error)
        if (active) setBackendReachable(false)
      } finally {
        running = false

        // Retry immediately if reconnection happened during a probe.
        if (active && rerunRequested) {
          rerunRequested = false
          void updateNetwork()
        }
      }
    }

    const handleOnline = () => {
      void updateNetwork()
    }

    window.addEventListener('online', handleOnline)
    void updateNetwork()

    const interval = window.setInterval(updateNetwork, syncInterval)

    return () => {
      active = false
      window.removeEventListener('online', handleOnline)
      window.clearInterval(interval)
    }
  }, [syncInterval])

  // Persist the latest 20 measurements.
  useEffect(() => {
    saveNetworkHistory(history)
  }, [history])

  // LIVE METRICS
  const metrics = [
    {
      title: 'Network Latency',
      value: network?.latency != null ? network.latency.toFixed(1) : '--',
      unit: 'ms',
      icon: Gauge,
      description: 'Browser-to-backend response time',
    },
    {
      title: 'Throughput',
      value: network?.throughput != null ? network.throughput.toFixed(2) : '--',
      unit: 'Mbps',
      icon: Activity,
      description: 'Measured download throughput',
    },
    {
      title: 'Jitter',
      value: network?.jitter != null ? network.jitter.toFixed(2) : '--',
      unit: 'ms',
      icon: Radio,
      description: 'Latency variation',
    },
    {
      title: 'Packet Loss',
      value: network ? network.packetLoss.toFixed(1) : '--',
      unit: '%',
      icon: Signal,
      description: 'Failed network probes',
    },
  ]

  const navigation = [
    { name: 'Overview', id: 'overview', icon: LayoutDashboard },
    { name: 'Network Monitor', id: 'network-monitor', icon: Network },
    { name: 'Prediction Engine', id: 'prediction-engine', icon: BrainCircuit },
    { name: 'Adaptive Systems', id: 'adaptive-systems', icon: Zap },
  ]

  const navigateToSection = (sectionId: string) => {
    setActiveSection(sectionId)

    if (sectionId === 'overview') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    document.getElementById(sectionId)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

  const adaptiveSystems = [
    {
      name: 'Resource Loading',
      icon: ArrowUpRight,
      status: adaptiveDecision
        ? adaptiveDecision.resourceMode.toUpperCase()
        : 'Waiting',
    },
    {
      name: 'API Prioritization',
      icon: ArrowDownRight,
      status: adaptiveDecision
        ? adaptiveDecision.quality === 'poor'
          ? 'Critical First'
          : 'Active'
        : 'Waiting',
    },
    {
      name: 'Adaptive Synchronization',
      icon: Clock,
      status: adaptiveDecision
        ? `${adaptiveDecision.syncInterval / 1000}s`
        : 'Waiting',
    },
    {
      name: 'Media Optimization',
      icon: Radio,
      status: adaptiveDecision
        ? adaptiveDecision.mediaQuality.toUpperCase()
        : 'Waiting',
    },
    {
      name: 'Intelligent Caching',
      icon: Database,
      status: adaptiveDecision
        ? adaptiveDecision.quality === 'poor'
          ? 'Extended'
          : 'Standard'
        : 'Waiting',
    },
    {
      name: 'Computation Management',
      icon: Server,
      status: adaptiveDecision
        ? adaptiveDecision.quality.toUpperCase()
        : 'Waiting',
    },
  ]

  return (
    <div
      data-theme={theme}
      className="min-h-screen flex"
    >
      {/* SIDEBAR */}
      <aside className="hidden md:flex w-64 border-r border-white/10 flex-col p-6">

        <div className="flex items-center gap-3 mb-12">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center">
            <Activity size={23} />
          </div>

          <div>
            <h1 className="text-xl font-bold tracking-wide">WebPulse</h1>
            <p className="text-xs text-slate-500">Network Intelligence</p>
          </div>
        </div>

        <p className="text-xs text-slate-500 uppercase tracking-widest mb-4">
          Workspace
        </p>

        <nav className="space-y-2">
          {navigation.map((item) => {
            const Icon = item.icon

            return (
              <button
                key={item.name}
                type="button"
                onClick={() => navigateToSection(item.id)}
                aria-current={activeSection === item.id ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-left transition-colors ${
                  activeSection === item.id
                    ? 'bg-blue-600/15 text-blue-400 border border-blue-500/20'
                    : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                }`}
              >
                <Icon size={18} />
                {item.name}
              </button>
            )
          })}
        </nav>

        <div className="mt-auto space-y-4">
          <div className="border border-white/10 rounded-xl p-4">
            <div className="flex items-center gap-2 text-sm mb-2">
              <ShieldCheck
                size={17}
                className={browserOnline && backendReachable ? 'text-emerald-400' : 'text-amber-400'}
              />
              System Status
            </div>

            <p className="text-xs text-slate-500">
              {!browserOnline
                ? 'Browser offline · Showing saved measurements'
                : backendReachable === true
                  ? 'Backend probe responding'
                  : backendReachable === false
                    ? 'Backend probe unavailable'
                    : 'Initializing monitor'}
            </p>
          </div>

          <div className="flex items-center gap-3 text-sm text-slate-400 px-2">
            <Settings size={18} />
            Settings
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main id="overview" className="flex-1 min-w-0 p-5 md:p-9">

        {/* HEADER */}
        <header className="flex flex-wrap justify-between items-center gap-4 mb-10">

          <div>
            <p className="text-sm text-slate-500 mb-1">
              Network Intelligence / Dashboard
            </p>

            <h2 className="text-2xl md:text-3xl font-bold">
              Network Overview
            </h2>

            <p className="text-sm text-slate-500 mt-2">
              Predict. Adapt. Stay connected.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">

            {/* THEME TOGGLE */}
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm transition hover:bg-white/5"
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
              <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            </button>

            {/* NETWORK STATUS */}
            <div className="flex items-center gap-3 border border-white/10 rounded-xl px-4 py-3">
              <span
                className={`w-2 h-2 rounded-full ${
                  !browserOnline || backendReachable === false
                    ? 'bg-red-400'
                    : backendReachable === true
                      ? 'bg-emerald-400'
                      : 'bg-amber-400'
                }`}
              />

              <div>
                <p className="text-sm text-slate-300">
                  {browserOnline ? 'BROWSER ONLINE' : 'BROWSER OFFLINE'}
                </p>

                <p className="text-xs text-slate-500 mt-1">
                  {!browserOnline
                    ? 'Showing saved measurements'
                    : backendReachable === true
                      ? 'Backend probe responding'
                      : backendReachable === false
                        ? 'Backend probe unavailable'
                        : monitoring ? 'Checking backend' : 'Initializing monitor'}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* API PRIORITY QUEUE TEST */}
        <section className="mb-8 rounded-2xl border border-blue-500/20 bg-[#101622] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold">API Priority Queue Test</h3>
              <p className="mt-1 text-sm text-slate-400">
                Check whether high-priority requests execute before low-priority requests.
              </p>
            </div>

            <button
              onClick={runPriorityTest}
              disabled={priorityTestRunning}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {priorityTestRunning ? 'Testing...' : 'Run Priority Test'}
            </button>
          </div>

          {priorityTestRunning && (
            <p className="mt-4 text-sm text-blue-300">
              Running queued requests. Please wait...
            </p>
          )}

          {priorityTestResult && (
            <div className="mt-5 border-t border-white/10 pt-4">
              <p className="mb-3 text-sm font-medium text-slate-200">
                Execution order
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {priorityTestResult.map((item, index) => (
                  <div
                    key={`${item.name}-${index}`}
                    className={`rounded-xl border p-4 ${
                      item.name === 'HIGH'
                        ? 'border-emerald-500/30 bg-emerald-500/5'
                        : 'border-white/10 bg-[#0b101a]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-xs text-slate-500">STEP {index + 1}</span>
                      <span className="text-[11px] uppercase tracking-wide text-emerald-400">
                        Completed
                      </span>
                    </div>

                    <p className={`text-lg font-semibold ${item.name === 'HIGH' ? 'text-emerald-300' : 'text-blue-300'}`}>
                      {item.name}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      {item.priority.toUpperCase()} priority
                    </p>

                    <p className="mt-3 text-xs tabular-nums text-slate-500">
                      Executed at +{item.elapsedMs} ms
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center gap-2 text-sm">
                {priorityTestResult.map((item, index) => (
                  <span key={`${item.name}-timeline`} className="flex items-center gap-2">
                    <span className="rounded-md bg-white/5 px-2 py-1 text-slate-300">
                      {item.name}
                    </span>
                    {index < priorityTestResult.length - 1 && (
                      <span className="text-slate-600">→</span>
                    )}
                  </span>
                ))}
              </div>

              <p className={`mt-4 text-sm ${
                priorityTestResult.map((item) => item.name).join(', ') === 'BLOCKER, HIGH, LOW'
                  ? 'text-emerald-400'
                  : 'text-amber-400'
              }`}>
                {priorityTestResult.map((item) => item.name).join(', ') === 'BLOCKER, HIGH, LOW'
                  ? 'Priority test passed! HIGH was waiting behind BLOCKER and executed before LOW.'
                  : 'Unexpected execution order. Review the queue implementation and try again.'}
              </p>
            </div>
          )}
        </section>

        {/* WELCOME PANEL */}
        <section className="relative overflow-hidden rounded-2xl border border-blue-500/20 bg-gradient-to-br from-blue-950/70 via-[#101b32] to-[#0b1020] p-6 md:p-8 mb-8">

          <div className="relative z-10 max-w-2xl">
            <div className="flex items-center gap-2 text-blue-400 text-sm mb-4">
              <BrainCircuit size={19} />
              PREDICTIVE NETWORK INTELLIGENCE
            </div>

            <h3 className="text-2xl md:text-3xl font-bold mb-3">
              Your network, one step ahead.
            </h3>

            <p className="text-slate-400 leading-relaxed text-sm md:text-base">
              WebPulse continuously analyzes connectivity patterns
              to anticipate network degradation and proactively
              adapt application behaviour.
            </p>

            <div className="mt-6 inline-flex items-center gap-2 text-xs text-blue-300 border border-blue-400/20 bg-blue-400/10 px-4 py-2 rounded-lg">
              <Activity size={15} />
              {monitoring
                ? 'Network measurements being collected'
                : 'Initializing network measurements'}
            </div>
          </div>

          <div className="absolute -right-12 -bottom-24 w-72 h-72 bg-blue-500/10 blur-3xl rounded-full" />
        </section>

        {/* NETWORK METRICS */}
        <section id="network-monitor" className="mb-9 scroll-mt-8">

          <div className="flex flex-wrap justify-between items-center gap-2 mb-5">
            <h3 className="text-lg font-semibold">Network Metrics</h3>

            <span className="text-xs text-slate-500">
              Automatic refresh · Every {syncInterval / 1000} seconds
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {metrics.map((metric) => {
              const Icon = metric.icon

              return (
                <div
                  key={metric.title}
                  className="border border-white/10 bg-[#101622] rounded-2xl p-5 hover:border-blue-500/30 transition"
                >
                  <div className="flex justify-between items-center mb-5">
                    <p className="text-sm text-slate-400">
                      {metric.title}
                    </p>

                    <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
                      <Icon size={19} />
                    </div>
                  </div>

                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="text-3xl font-bold">
                      {metric.value}
                    </span>

                    <span className="text-sm text-slate-500">
                      {metric.unit}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500">
                    {metric.description}
                  </p>
                </div>
              )
            })}
          </div>
        </section>

        {/* LOWER DASHBOARD */}
        <section className="grid grid-cols-1 xl:grid-cols-2 gap-5 mb-8">

          {/* PREDICTION ENGINE */}
          <div id="prediction-engine" className="border border-white/10 bg-[#101622] rounded-2xl p-6 scroll-mt-8">

            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400">
                <BrainCircuit size={21} />
              </div>

              <div>
                <h3 className="font-semibold">Prediction Engine</h3>
                <p className="text-xs text-slate-500">
                  Short-term connectivity forecasting
                </p>
              </div>
            </div>

            <div className="border border-white/10 rounded-xl p-6 bg-[#0b101a]">
              {prediction ? (
                <div>
                  <div className="flex justify-between items-center mb-5">
                    <div>
                      <p className="text-xs text-slate-500 mb-1">
                        NETWORK RISK SCORE
                      </p>

                      <p className="text-4xl font-bold">
                        {prediction.riskScore}
                        <span className="text-lg text-slate-500"> / 100</span>
                      </p>
                    </div>

                    <span className={`px-3 py-2 rounded-lg text-xs font-semibold ${
                      prediction.status === 'stable'
                        ? 'bg-emerald-500/10 text-emerald-400'
                        : prediction.status === 'warning'
                          ? 'bg-amber-500/10 text-amber-400'
                          : 'bg-red-500/10 text-red-400'
                    }`}>
                      {prediction.status.toUpperCase()}
                    </span>
                  </div>

                  <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden mb-5">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        prediction.status === 'stable'
                          ? 'bg-emerald-400'
                          : prediction.status === 'warning'
                            ? 'bg-amber-400'
                            : 'bg-red-400'
                      }`}
                      style={{ width: `${prediction.riskScore}%` }}
                    />
                  </div>

                  <p className="text-sm text-slate-200 mb-3">
                    {prediction.message}
                  </p>

                  {prediction.predictedWithinSeconds !== null && (
                    <p className="text-xs text-amber-400 mb-4">
                      Potential degradation indicated within approximately {prediction.predictedWithinSeconds} seconds.
                    </p>
                  )}

                  <div className="border-t border-white/10 pt-4">
                    <p className="text-xs text-slate-500 uppercase tracking-wider mb-3">
                      Risk Factors
                    </p>

                    {prediction.reasons.length > 0 ? (
                      <ul className="space-y-2">
                        {prediction.reasons.map((reason, index) => (
                          <li
                            key={index}
                            className="text-sm text-slate-300 flex items-center gap-2"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                            {reason}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-emerald-400">
                        No risk factors detected by current rules.
                      </p>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 mt-5">
                    Rule-based risk assessment · Updates with adaptive sync
                  </p>
                </div>
              ) : (
                <div className="text-center p-5">
                  <Clock size={30} className="mx-auto text-slate-600 mb-3" />
                  <p className="text-slate-300 font-medium mb-2">
                    Initializing prediction engine
                  </p>
                  <p className="text-xs text-slate-500">
                    Collecting network measurements for risk analysis.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* NETWORK ACTIVITY */}
          <div className="border border-white/10 bg-[#101622] rounded-2xl p-6">

            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
                <Activity size={21} />
              </div>

              <div>
                <h3 className="font-semibold">Network Activity</h3>
                <p className="text-xs text-slate-500">
                  Connectivity performance history
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0b101a] p-5">
              <div className="flex justify-between items-center mb-5">
                <div>
                  <p className="text-sm font-medium text-slate-200">
                    {selectedMetric === 'packetLoss'
                      ? 'Packet Loss History'
                      : `${selectedMetric.charAt(0).toUpperCase() + selectedMetric.slice(1)} History`}
                  </p>

                  <p className="text-xs text-slate-500 mt-1">
                    Last 20 measurements
                  </p>
                </div>

                <span className="text-xs text-blue-400">LIVE</span>
              </div>

              <div className="flex flex-wrap gap-2 mb-4">
                {[
                  { label: 'Latency', value: 'latency' },
                  { label: 'Throughput', value: 'throughput' },
                  { label: 'Jitter', value: 'jitter' },
                  { label: 'Packet Loss', value: 'packetLoss' },
                ].map((metric) => (
                  <button
                    key={metric.value}
                    onClick={() => setSelectedMetric(metric.value as typeof selectedMetric)}
                    className={`px-3 py-2 rounded-lg text-xs transition ${
                      selectedMetric === metric.value
                        ? 'bg-blue-600 text-white'
                        : 'bg-white/5 text-slate-400 hover:bg-white/10'
                    }`}
                  >
                    {metric.label}
                  </button>
                ))}
              </div>

              {history.length > 0 ? (
                <>
                  <div className="flex items-end gap-1 h-36 border-b border-white/10 pb-2">
                    {history.map((item, index) => {
                      const metricValue = item[selectedMetric]

                      const values = history.map(
                        (entry) => entry[selectedMetric] ?? 0
                      )

                      const maxValue = Math.max(...values, 1)

                      const height = metricValue !== null
                        ? Math.max(5, (metricValue / maxValue) * 100)
                        : 5

                      return (
                        <div
                          key={index}
                          title={metricValue !== null
                            ? `${metricValue.toFixed(2)} ${
                                selectedMetric === 'throughput'
                                  ? 'Mbps'
                                  : selectedMetric === 'packetLoss'
                                    ? '%'
                                    : 'ms'
                              }`
                            : 'No measurement'}
                          className="flex-1 rounded-t-sm bg-blue-500/80 hover:bg-blue-400 transition-all"
                          style={{ height: `${height}%` }}
                        />
                      )
                    })}
                  </div>

                  <div className="flex justify-between mt-3 text-xs text-slate-500">
                    <span>Oldest</span>
                    <span>Latest</span>
                  </div>

                  <div className="mt-5 border-t border-white/10 pt-4">
                    <p className="text-xs text-slate-500 mb-1">
                      {`CURRENT ${selectedMetric === 'packetLoss'
                        ? 'PACKET LOSS'
                        : selectedMetric.toUpperCase()}`}
                    </p>

                    <p className="text-2xl font-bold text-slate-100">
                      {network?.[selectedMetric] != null
                        ? `${network[selectedMetric]!.toFixed(2)} ${
                            selectedMetric === 'throughput'
                              ? 'Mbps'
                              : selectedMetric === 'packetLoss'
                                ? '%'
                                : 'ms'
                          }`
                        : '--'}
                    </p>
                  </div>
                </>
              ) : (
                <p className="text-sm text-slate-500 text-center py-12">
                  Waiting for network measurements...
                </p>
              )}
            </div>
          </div>
        </section>

        {/* ADAPTIVE SYSTEMS */}
        <section id="adaptive-systems" className="border border-white/10 bg-[#101622] rounded-2xl p-6 scroll-mt-8">

          <h3 className="font-semibold mb-5">
            Adaptive Systems
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {adaptiveSystems.map((item) => {
              const Icon = item.icon

              return (
                <div
                  key={item.name}
                  className="flex items-center gap-3 p-4 rounded-xl bg-[#0b101a] border border-white/5"
                >
                  <Icon size={19} className="text-blue-400" />

                  <span className="text-sm text-slate-300">
                    {item.name}
                  </span>

                  <span className="ml-auto text-xs text-slate-400">
                    {item.status}
                  </span>
                </div>
              )
            })}
          </div>
        </section>

        {/* NEXT DEVELOPMENT STEP */}
        <section className="mt-8 rounded-2xl border border-blue-500/20 bg-[#101622] p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <Signal size={19} className="text-blue-400" />
            </div>

            <div>
              <h3 className="text-lg font-semibold">Next Development Step</h3>
              <p className="text-xs text-blue-300">
                Offline connectivity and recovery
              </p>
            </div>
          </div>

          <p className="text-sm text-slate-400 mb-4">
            WebPulse now detects browser connectivity, distinguishes browser status from backend reachability, preserves the last successful measurements, and retries after reconnection.
          </p>

          <div className="space-y-2">
            {[
              'Browser online/offline event detection — implemented.',
              'Separate backend probe status — implemented.',
              'Preserve the last successful measurements — implemented.',
              'Retry network measurement after reconnection — implemented.',
              'Verify offline reload and queued-data synchronization — next.',
            ].map((requirement) => (
              <div key={requirement} className="flex items-start gap-2 text-sm text-slate-300">
                <span className="mt-0.5 text-blue-400">•</span>
                <span>{requirement}</span>
              </div>
            ))}
          </div>
        </section>

        {/* FOOTER */}
        <footer className="mt-10 text-center text-xs text-slate-600">
          WebPulse · Predictive Network-Aware Application
        </footer>
      </main>
    </div>
  )
}

export default App
