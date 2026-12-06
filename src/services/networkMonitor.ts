
import { prioritizeRequest } from './apiPriority'

export interface NetworkMetrics {
  latency: number | null
  throughput: number | null
  jitter: number | null
  packetLoss: number
  online: boolean
  updatedAt: number
}

const latencyHistory: number[] = []
const probeHistory: boolean[] = []

let previousThroughput: number | null = null

// Measure network latency using a high-priority request.
async function measureLatency(): Promise<number | null> {
  const start = performance.now()

  try {
    const response = await prioritizeRequest(
      () =>
        fetch(`/api/probe?t=${Date.now()}`, {
          cache: 'no-store',
        }),
      'high'
    )

    if (!response.ok) throw new Error('Probe failed')

    await response.json()

    const latency = performance.now() - start

    latencyHistory.push(latency)

    if (latencyHistory.length > 10) {
      latencyHistory.shift()
    }

    probeHistory.push(true)

    if (probeHistory.length > 20) {
      probeHistory.shift()
    }

    return latency
  } catch {
    probeHistory.push(false)

    if (probeHistory.length > 20) {
      probeHistory.shift()
    }

    return null
  }
}

// Calculate jitter.
function calculateJitter(): number | null {
  if (latencyHistory.length < 2) return null

  let totalDifference = 0

  for (let i = 1; i < latencyHistory.length; i++) {
    totalDifference += Math.abs(
      latencyHistory[i] - latencyHistory[i - 1]
    )
  }

  return totalDifference / (latencyHistory.length - 1)
}

// Calculate packet loss.
function calculatePacketLoss(): number {
  if (probeHistory.length === 0) return 0

  const failures = probeHistory.filter(
    (success) => !success
  ).length

  return (failures / probeHistory.length) * 100
}

// Measure download throughput using a low-priority request.
async function measureThroughput(
  size: number
): Promise<number | null> {
  try {
    const start = performance.now()

    const response = await prioritizeRequest(
      () =>
        fetch(
          `/api/download-test?size=${size}&t=${Date.now()}`,
          { cache: 'no-store' }
        ),
      'low'
    )

    if (!response.ok) throw new Error('Download failed')

    const data = await response.arrayBuffer()

    const duration = (performance.now() - start) / 1000

    if (duration <= 0) return previousThroughput

    const speed = (data.byteLength * 8) / duration / 1_000_000

    previousThroughput = speed

    return speed
  } catch {
    return previousThroughput
  }
}

// Main monitoring function with adaptive resource usage.
export async function measureNetwork(): Promise<NetworkMetrics> {

  // Do not send network requests when the browser reports offline.
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      latency: null,
      throughput: previousThroughput,
      jitter: calculateJitter(),
      packetLoss: calculatePacketLoss(),
      online: false,
      updatedAt: Date.now(),
    }
  }

  const latency = await measureLatency()
  const packetLoss = calculatePacketLoss()

  // If the backend cannot be reached, skip the download test.
  if (latency === null) {
    return {
      latency: null,
      throughput: previousThroughput,
      jitter: calculateJitter(),
      packetLoss,
      online: false,
      updatedAt: Date.now(),
    }
  }

  // Poor connection: avoid non-essential throughput downloads.
  if (latency > 200 || packetLoss > 10) {
    return {
      latency,
      throughput: previousThroughput,
      jitter: calculateJitter(),
      packetLoss,
      online: true,
      updatedAt: Date.now(),
    }
  }

  // Moderate connection: use a smaller 256 KB download.
  // Good connection: use the normal 1 MB download.
  const downloadSize =
    latency > 100 || packetLoss > 2
      ? 256 * 1024
      : 1024 * 1024

  const throughput = await measureThroughput(downloadSize)

  return {
    latency,
    throughput,
    jitter: calculateJitter(),
    packetLoss,
    online: true,
    updatedAt: Date.now(),
  }
}
