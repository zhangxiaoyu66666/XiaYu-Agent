const cancelled = () => new DOMException('XIAPACK_TASK_CANCELLED', 'AbortError')

export function createXiapackTaskQueue({
  concurrency = 3, maxPending = 32, failureTtlMs = 500, signal,
} = {}) {
  if (!Number.isSafeInteger(concurrency) || concurrency < 1 || !Number.isSafeInteger(maxPending)
    || maxPending < concurrency || !Number.isFinite(failureTtlMs) || failureTtlMs < 0) {
    throw Error('XIAPACK_TASK_QUEUE_OPTIONS_INVALID')
  }
  const active = new Map()
  const waiting = new Set()
  const running = new Set()
  const failures = new Map()
  let disposed = false

  function settleWaiter(entry, waiter, failed, result) {
    entry.waiters.delete(waiter)
    waiter.signal?.removeEventListener('abort', waiter.cancel)
    if (failed) waiter.reject(result)
    else waiter.resolve(result)
  }

  function cancelEntry(entry) {
    if (active.get(entry.key) === entry) active.delete(entry.key)
    waiting.delete(entry)
    for (const waiter of entry.waiters) settleWaiter(entry, waiter, true, cancelled())
    entry.controller.abort()
  }

  async function execute(entry) {
    try {
      entry.controller.signal.throwIfAborted()
      const result = await entry.task({ signal: entry.controller.signal })
      for (const waiter of entry.waiters) settleWaiter(entry, waiter, false, result)
    } catch (error) {
      if (!entry.controller.signal.aborted && error?.name !== 'AbortError' && failureTtlMs) {
        failures.set(entry.key, { error, until: Date.now() + failureTtlMs })
        if (failures.size > maxPending) failures.delete(failures.keys().next().value)
      }
      for (const waiter of entry.waiters) settleWaiter(entry, waiter, true, error)
    } finally {
      running.delete(entry)
      if (active.get(entry.key) === entry) active.delete(entry.key)
      pump()
    }
  }

  function pump() {
    while (!disposed && waiting.size && running.size < concurrency) {
      const entry = waiting.values().next().value
      waiting.delete(entry)
      running.add(entry)
      void execute(entry)
    }
  }

  function run(key, task, { signal: waiterSignal } = {}) {
    if (disposed || waiterSignal?.aborted) return Promise.reject(cancelled())
    const failure = failures.get(key)
    if (failure?.until > Date.now()) return Promise.reject(failure.error)
    failures.delete(key)
    let entry = active.get(key)
    if (!entry) {
      if (waiting.size + running.size >= maxPending) return Promise.reject(Error('XIAPACK_TASK_QUEUE_BUSY'))
      entry = { key, task, controller: new AbortController(), waiters: new Set() }
      active.set(key, entry)
      waiting.add(entry)
    }
    return new Promise((resolve, reject) => {
      const waiter = { signal: waiterSignal, resolve, reject, cancel() {
        settleWaiter(entry, waiter, true, cancelled())
        if (!entry.waiters.size) cancelEntry(entry)
      } }
      entry.waiters.add(waiter)
      waiterSignal?.addEventListener('abort', waiter.cancel, { once: true })
      pump()
    })
  }

  function dispose() {
    if (disposed) return
    disposed = true
    signal?.removeEventListener('abort', dispose)
    for (const entry of active.values()) cancelEntry(entry)
    failures.clear()
  }
  if (signal?.aborted) dispose()
  else signal?.addEventListener('abort', dispose, { once: true })

  return Object.freeze({ run, dispose })
}
