export type RequestPriority = 'high' | 'normal' | 'low'

interface QueuedRequest<T> {
  id: number
  priority: RequestPriority
  execute: () => Promise<T>
  resolve: (value: T) => void
  reject: (reason: unknown) => void
}

let nextId = 0

const priorityOrder: Record<RequestPriority, number> = {
  high: 1,
  normal: 2,
  low: 3,
}

const queue: QueuedRequest<unknown>[] = []

let activeRequests = 0
let maxConcurrentRequests = 3

export function setMaxConcurrentRequests(limit: number) {
  maxConcurrentRequests = Math.max(1, limit)
  processQueue()
}

export function prioritizeRequest<T>(
  execute: () => Promise<T>,
  priority: RequestPriority = 'normal'
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    queue.push({
      id: nextId++,
      priority,
      execute,
      resolve: resolve as (value: unknown) => void,
      reject,
    })

    queue.sort(
      (a, b) =>
        priorityOrder[a.priority] - priorityOrder[b.priority] ||
        a.id - b.id
    )

    processQueue()
  })
}

function processQueue() {
  while (
    activeRequests < maxConcurrentRequests &&
    queue.length > 0
  ) {
    const request = queue.shift()!

    activeRequests++

    request.execute()
      .then(request.resolve)
      .catch(request.reject)
      .finally(() => {
        activeRequests--
        processQueue()
      })
  }
}

export interface PriorityTestStep {
  name: 'BLOCKER' | 'HIGH' | 'LOW'
  priority: RequestPriority
  elapsedMs: number
}

// Test that a waiting high-priority request runs before a waiting low-priority request.
export async function testPriorityOrder(): Promise<PriorityTestStep[]> {
  const originalLimit = maxConcurrentRequests
  const executionOrder: PriorityTestStep[] = []
  const testStartedAt = performance.now()

  const recordExecution = (
    name: PriorityTestStep['name'],
    priority: RequestPriority
  ) => {
    executionOrder.push({
      name,
      priority,
      elapsedMs: Math.round(performance.now() - testStartedAt),
    })
  }

  try {
    // One active request lets the other two wait in the queue.
    setMaxConcurrentRequests(1)

    const blocker = prioritizeRequest(async () => {
      await new Promise((resolve) => setTimeout(resolve, 1000))
      recordExecution('BLOCKER', 'normal')
      return 'BLOCKER'
    }, 'normal')

    // LOW is submitted first, then HIGH. The queue should reorder them.
    const low = prioritizeRequest(async () => {
      recordExecution('LOW', 'low')
      return 'LOW'
    }, 'low')

    const high = prioritizeRequest(async () => {
      recordExecution('HIGH', 'high')
      return 'HIGH'
    }, 'high')

    await Promise.all([blocker, low, high])

    return executionOrder
  } finally {
    setMaxConcurrentRequests(originalLimit)
  }
}
