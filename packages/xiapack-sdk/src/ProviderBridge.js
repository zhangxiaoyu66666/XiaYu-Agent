export const XIAPACK_PROVIDER_QUERY = 'extensions.queryProvider'
export const XIAPACK_PROVIDER_READY = 'provider.ready'
export const XIAPACK_PROVIDER_INVOKE = 'provider.invoke'
export const XIAPACK_PROVIDER_CANCEL = 'provider.cancel'
export const XIAPACK_PROVIDER_COMPLETE = 'provider.complete'
export const XIAPACK_PROVIDER_FAIL = 'provider.fail'
export const XIAPACK_PROVIDER_INPUT_BYTES = 64 * 1024
export const XIAPACK_PROVIDER_OUTPUT_BYTES = 256 * 1024

const encoder = new TextEncoder()

export function boundedProviderJson(value, maxBytes, errorCode) {
  let estimatedUnits = 0
  try {
    const encoded = JSON.stringify(value, (key, item) => {
      const type = typeof item
      if (type === 'number' && !Number.isFinite(item)) throw Error(errorCode)
      if (item && type === 'object' && !Array.isArray(item)) {
        const prototype = Object.getPrototypeOf(item)
        if (prototype && Object.getPrototypeOf(prototype) !== null) throw Error(errorCode)
      } else if (item !== null && !['object', 'string', 'number', 'boolean'].includes(type)) {
        throw Error(errorCode)
      }
      estimatedUnits += key.length + Math.max(1, type === 'string' ? item.length : 0)
      if (estimatedUnits > maxBytes) throw Error(errorCode)
      return item
    })
    if (!encoded || encoder.encode(encoded).byteLength > maxBytes) throw Error(errorCode)
    return JSON.parse(encoded)
  } catch {
    throw Error(errorCode)
  }
}

export function createXiapackProviderBridge({ identity, call, on }) {
  let registered = null
  let disposed = false

  function registerProvider(providerId, handler) {
    if (disposed || identity.role !== 'provider' || identity.providerId !== providerId) {
      throw Error('XIAPACK_PROVIDER_ROLE_DENIED')
    }
    if (registered || typeof handler !== 'function') throw Error('XIAPACK_PROVIDER_HANDLER_INVALID')
    const declaration = { providerId, schemaVersion: identity.schemaVersion }
    let active
    const unsubscribe = on(XIAPACK_PROVIDER_INVOKE, async invocation => {
      if (active || !invocation?.callId || invocation.providerId !== providerId
        || invocation.schemaVersion !== declaration.schemaVersion) return
      const abort = new AbortController()
      const token = { ...declaration, callId: invocation.callId }
      active = { abort, id: token.callId }
      try {
        const result = (await handler(invocation.params, { ...token, signal: abort.signal })) ?? null
        if (abort.signal.aborted) return
        const response = boundedProviderJson(result, XIAPACK_PROVIDER_OUTPUT_BYTES, 'XIAPACK_PROVIDER_RESULT_INVALID')
        active = undefined
        await call(XIAPACK_PROVIDER_COMPLETE, { ...token, result: response })
      } catch (error) {
        if (active?.id !== token.callId) return
        active = undefined
        if (!abort.signal.aborted) {
          const code = error?.message === 'XIAPACK_PROVIDER_RESULT_INVALID' ? error.message : 'XIAPACK_PROVIDER_FAILED'
          await call(XIAPACK_PROVIDER_FAIL, { ...token, code }).catch(() => {})
        }
      }
    })
    const stop = on(XIAPACK_PROVIDER_CANCEL, ({ callId }) => {
      if (active?.id === callId) active.abort.abort()
    })
    const unregister = () => { active?.abort.abort(); unsubscribe(); stop() }
    registered = unregister
    void call(XIAPACK_PROVIDER_READY, declaration).catch(unregister)
    return unregister
  }

  const extensions = Object.freeze({
    registerProvider,
    queryProvider: ({ signal, ...request }) => call(XIAPACK_PROVIDER_QUERY, request, { signal }),
  })
  return { extensions, dispose() { disposed = true; registered?.(); registered = null } }
}
