import { isCancellableXiapackOperation, isCancellableXiapackRead, reservedLane } from './RpcPolicy.js'

const MAX_PENDING = 96
const MAX_ORDINARY_PENDING = 64
let clientSequence = 0

export function createXiapackRpcRequests({ send, idPrefix, timeoutMs }) {
  const pending = new Map()
  const prefix = `${String(idPrefix).slice(0, 64)}-${globalThis.crypto?.randomUUID?.() ?? ++clientSequence}`
  let ordinary = 0
  let sequence = 0
  let disposed = false

  function finish(id, ok, result) {
    const entry = pending.get(id)
    if (!entry) return
    pending.delete(id)
    clearTimeout(entry.timer)
    entry.signal?.removeEventListener('abort', entry.abort)
    if (!entry.reserved) ordinary--
    if (ok) entry.resolve(result)
    else entry.reject(result)
  }

  function retire(id, error) {
    const entry = pending.get(id)
    if (!entry) return
    finish(id, false, error)
    if (entry.cancellable) {
      try { send({ type: 'cancel', id }) } catch { /* The owning frame may already be gone. */ }
    }
  }

  function request(method, params, { waitForUser = false, signal } = {}) {
    if (disposed) return Promise.reject(Error('XIAPACK_RPC_DISPOSED'))
    const cancellable = isCancellableXiapackOperation(method) || (!waitForUser && isCancellableXiapackRead(method, params))
    if (signal && !cancellable) return Promise.reject(Error('XIAPACK_RPC_SIGNAL_UNSUPPORTED'))
    if (signal?.aborted) return Promise.reject(new DOMException('XIAPACK_RPC_CANCELLED', 'AbortError'))
    const reserved = waitForUser || Boolean(reservedLane(method, params))
    if (pending.size >= MAX_PENDING || (!reserved && ordinary >= MAX_ORDINARY_PENDING)) {
      return Promise.reject(Error('XIAPACK_RPC_BUSY'))
    }
    const id = `${prefix}-${++sequence}`
    return new Promise((resolve, reject) => {
      const abort = () => retire(id, new DOMException('XIAPACK_RPC_CANCELLED', 'AbortError'))
      const timer = waitForUser ? undefined : setTimeout(() => retire(id, Error(`XIAPACK_RPC_TIMEOUT: ${method}`)), timeoutMs)
      pending.set(id, { resolve, reject, timer, signal, abort, reserved, cancellable })
      if (!reserved) ordinary++
      signal?.addEventListener('abort', abort, { once: true })
      try { send({ type: 'request', id, method, params }) }
      catch (error) { finish(id, false, error) }
    })
  }

  return {
    request,
    respond({ id, ok, result, error }) {
      finish(id, ok, ok ? result : Error(error || 'XIAPACK_RPC_FAILED'))
    },
    dispose() {
      if (disposed) return
      disposed = true
      for (const id of pending.keys()) retire(id, Error('XIAPACK_RPC_DISPOSED'))
    },
  }
}
