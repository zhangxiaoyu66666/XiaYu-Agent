export const XIAPACK_RPC_CHANNEL = 'xiadev-extension-v1'
export const XIAPACK_COMMAND_RUN = 'command.invoke'
export const XIAPACK_COMMAND_READY = 'command.ready'
export const XIAPACK_COMMAND_CANCEL = 'command.cancel'
export const XIAPACK_COMMAND_RESULT = 'command.result'

export function boundedXiapackCommandResult(result) {
  const encoded = JSON.stringify(result ?? null)
  if (!encoded || encoded.length > 16_384) throw Error('XIAPACK_COMMAND_RESULT_INVALID')
  return JSON.parse(encoded)
}

export function createXiapackCommandBridge({ identity, send }) {
  const handlers = new Map()
  let ready = false
  let invocation = null
  let disposed = false

  function announceReady() {
    if (identity.role !== 'command' || ready || disposed) return
    if (!handlers.has(identity.commandId)) return
    ready = true
    send({ type: 'event', method: XIAPACK_COMMAND_READY, params: { commandId: identity.commandId } })
  }

  function register(commandId, handler) {
    if (typeof commandId !== 'string' || !commandId || typeof handler !== 'function') {
      throw Error('XIAPACK_COMMAND_HANDLER_INVALID')
    }
    if (handlers.has(commandId)) throw Error('XIAPACK_COMMAND_HANDLER_ALREADY_REGISTERED')
    handlers.set(commandId, handler)
    announceReady()
    return () => { if (handlers.get(commandId) === handler) handlers.delete(commandId) }
  }

  async function handle(message) {
    if (disposed) return
    if (message.method === XIAPACK_COMMAND_CANCEL) {
      if (invocation?.id === message.params?.id) invocation.abort.abort()
      return
    }
    const { commandId, context } = message.params ?? {}
    if (identity.role !== 'command') return
    const handler = handlers.get(commandId)
    if (invocation || message.type !== 'request' || !message.id || commandId !== identity.commandId) return
    const abort = new AbortController()
    invocation = { id: message.id, abort }
    try {
      if (!handler) throw Error('XIAPACK_COMMAND_HANDLER_UNAVAILABLE')
      const result = await handler(context, { signal: abort.signal })
      if (!abort.signal.aborted) send({ type: 'response', id: message.id, ok: true, result: boundedXiapackCommandResult(result) })
    } catch (error) {
      if (!abort.signal.aborted) send({ type: 'response', id: message.id, ok: false,
        error: String(error?.message ?? error).slice(0, 400) })
    }
  }

  return {
    register, handle,
    dispose() {
      disposed = true
      invocation?.abort.abort()
      handlers.clear()
    },
  }
}
