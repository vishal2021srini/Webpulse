
import type { NetworkMetrics } from './networkMonitor'

export type NetworkQuality = 'good' | 'moderate' | 'poor'

export interface AdaptiveDecision {
  quality: NetworkQuality
  resourceMode: 'full' | 'reduced' | 'minimal'
  syncInterval: number
  mediaQuality: 'high' | 'medium' | 'low'
  recommendations: string[]
}

export function evaluateNetwork(
  metrics: NetworkMetrics
): AdaptiveDecision {
  const recommendations: string[] = []

  let quality: NetworkQuality = 'good'
  let resourceMode: AdaptiveDecision['resourceMode'] = 'full'
  let syncInterval = 3000
  let mediaQuality: AdaptiveDecision['mediaQuality'] = 'high'

  if (!metrics.online) {
    quality = 'poor'
    resourceMode = 'minimal'
    syncInterval = 15000
    mediaQuality = 'low'

    recommendations.push('Connection unavailable. Use cached resources where possible.')
  } else if (
    (metrics.latency !== null && metrics.latency > 200) ||
    (metrics.throughput !== null && metrics.throughput < 1) ||
    metrics.packetLoss > 10
  ) {
    quality = 'poor'
    resourceMode = 'minimal'
    syncInterval = 15000
    mediaQuality = 'low'

    recommendations.push('Reduce non-essential resource loading.')
    recommendations.push('Prioritize critical API requests.')
    recommendations.push('Use lower-quality media.')
  } else if (
    (metrics.latency !== null && metrics.latency > 100) ||
    (metrics.throughput !== null && metrics.throughput < 5) ||
    (metrics.jitter !== null && metrics.jitter > 30) ||
    metrics.packetLoss > 2
  ) {
    quality = 'moderate'
    resourceMode = 'reduced'
    syncInterval = 7000
    mediaQuality = 'medium'

    recommendations.push('Reduce background synchronization frequency.')
    recommendations.push('Prefer optimized resources.')
    recommendations.push('Use medium-quality media.')
  } else {
    recommendations.push('Network conditions support normal application behaviour.')
  }

  return {
    quality,
    resourceMode,
    syncInterval,
    mediaQuality,
    recommendations,
  }
}
