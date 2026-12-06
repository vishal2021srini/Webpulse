
import type { NetworkMetrics } from './networkMonitor'
export interface PredictionResult {
  riskScore: number
  status: 'stable' | 'warning' | 'critical'
  message: string
  predictedWithinSeconds: number | null
  reasons: string[]
}

const history: NetworkMetrics[] = []

export function predictNetwork(
  metrics: NetworkMetrics
): PredictionResult {

  history.push(metrics)

  // Maintain the latest 10 measurements
  if (history.length > 10) {
    history.shift()
  }

  let risk = 0
  const reasons: string[] = []

  // Latency analysis
  if (metrics.latency !== null) {
    if (metrics.latency > 200) {
      risk += 30
      reasons.push('High network latency')
    } else if (metrics.latency > 100) {
      risk += 15
      reasons.push('Increasing network latency')
    }
  }

  // Jitter analysis
  if (metrics.jitter !== null) {
    if (metrics.jitter > 50) {
      risk += 25
      reasons.push('High connection instability')
    } else if (metrics.jitter > 25) {
      risk += 12
      reasons.push('Elevated network jitter')
    }
  }

  // Packet loss analysis
  if (metrics.packetLoss > 10) {
    risk += 30
    reasons.push('Significant packet loss')
  } else if (metrics.packetLoss > 2) {
    risk += 15
    reasons.push('Packet loss detected')
  }

  // Throughput analysis
  if (metrics.throughput !== null && history.length >= 3) {
    const previous = history[history.length - 3].throughput

    if (
      previous !== null &&
      metrics.throughput < previous * 0.6
    ) {
      risk += 20
      reasons.push('Throughput dropping rapidly')
    }
  }

  // Connectivity status
  if (!metrics.online) {
    risk = 100
    reasons.push('Network connection unavailable')
  }

  risk = Math.min(risk, 100)

  let status: PredictionResult['status'] = 'stable'
  let message = 'Network conditions are stable.'
  let predictedWithinSeconds: number | null = null

  if (risk >= 60) {
    status = 'critical'
    message = 'Network degradation risk is critical.'
    predictedWithinSeconds = 5
  } else if (risk >= 30) {
    status = 'warning'
    message = 'Network degradation may occur soon.'
    predictedWithinSeconds = 15
  }

  return {
    riskScore: risk,
    status,
    message,
    predictedWithinSeconds,
    reasons
  }
}
