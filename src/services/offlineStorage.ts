
import type { NetworkMetrics } from './networkMonitor'

const STORAGE_KEY = 'webpulse-network-history'
const MAX_HISTORY = 20

export function saveNetworkHistory(
  history: NetworkMetrics[]
): void {
  try {
    const recentHistory = history.slice(-MAX_HISTORY)

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(recentHistory)
    )
  } catch (error) {
    console.error('Unable to save network history:', error)
  }
}

export function loadNetworkHistory(): NetworkMetrics[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)

    if (!stored) return []

    const parsed: unknown = JSON.parse(stored)

    if (!Array.isArray(parsed)) return []

    return parsed.slice(-MAX_HISTORY) as NetworkMetrics[]
  } catch (error) {
    console.error('Unable to load network history:', error)
    return []
  }
}
