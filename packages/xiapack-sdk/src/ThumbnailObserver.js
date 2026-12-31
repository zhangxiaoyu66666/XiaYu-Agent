export function createXiapackThumbnailObserver({
  load, root = null, rootMargin = '120px', batchSize = 16, signal,
  windowRef = root?.ownerDocument.defaultView ?? globalThis.window, onError,
}) {
  if (typeof load !== 'function' || !Number.isSafeInteger(batchSize) || batchSize < 1 || batchSize > 16) {
    throw TypeError('XIAPACK_THUMBNAIL_OPTIONS_INVALID')
  }
  const records = new Map()
  const failures = new Map()
  let flight
  let queued = false
  let disposed = false
  const observer = new windowRef.IntersectionObserver(changes => {
    for (const { target, isIntersecting } of changes) {
      const record = records.get(target)
      if (!record || record.visible === isIntersecting) continue
      record.visible = isIntersecting
      if (!isIntersecting) release(record)
    }
    refresh()
  }, { root, rootMargin })

  function release(record) {
    record.attempted = false
    if (!record.url) return
    const { image, url, placeholder } = record
    if (image.getAttribute('src') === url) {
      if (placeholder === null) image.removeAttribute('src')
      else image.setAttribute('src', placeholder)
    }
    record.url = undefined
  }

  function draw(record, value) {
    record.attempted = true
    if (typeof value !== 'string' || !value.startsWith('data:image/') || !record.image.isConnected) return
    record.url = value
    record.image.setAttribute('src', value)
  }

  function rememberFailure(key) {
    failures.delete(key)
    failures.set(key, Date.now() + 500)
    if (failures.size > batchSize * 4) failures.delete(failures.keys().next().value)
  }

  async function loadVisible() {
    queued = false
    if (disposed || flight) return
    const keys = new Set()
    const visibleUrls = new Map()
    for (const record of records.values()) {
      if (record.visible && record.url) visibleUrls.set(record.key, record.url)
    }
    for (const record of records.values()) {
      if (!record.visible || record.attempted) continue
      if (visibleUrls.has(record.key)) {
        draw(record, visibleUrls.get(record.key))
        continue
      }
      if ((failures.get(record.key) ?? 0) > Date.now()) {
        record.attempted = true
        continue
      }
      keys.add(record.key)
      if (keys.size === batchSize) break
    }
    if (!keys.size) return
    const request = { keys, controller: new AbortController() }
    flight = request
    try {
      const values = await load([...keys], { signal: request.controller.signal })
      if (request.controller.signal.aborted) return
      for (const key of keys) if (!values.has(key)) rememberFailure(key)
      for (const record of records.values()) {
        if (record.visible && !record.attempted && keys.has(record.key)) draw(record, values.get(record.key))
      }
    } catch (error) {
      if (request.controller.signal.aborted) return
      for (const key of keys) rememberFailure(key)
      onError?.(error)
    } finally {
      flight = undefined
      refresh()
    }
  }

  function refresh() {
    if (disposed) return
    if (flight) {
      if (![...records.values()].some(record => record.visible && flight.keys.has(record.key))) flight.controller.abort()
      return
    }
    if (queued) return
    queued = true
    queueMicrotask(loadVisible)
  }

  function observe(image, key) {
    if (disposed) return () => {}
    if (records.has(image)) throw Error('XIAPACK_THUMBNAIL_ALREADY_OBSERVED')
    const record = { image, key, placeholder: image.getAttribute('src'), visible: false, attempted: false }
    records.set(image, record)
    observer.observe(image)
    return () => {
      if (records.get(image) !== record) return
      observer.unobserve(image)
      records.delete(image)
      release(record)
      refresh()
    }
  }

  function dispose() {
    if (disposed) return
    disposed = true
    signal?.removeEventListener('abort', dispose)
    observer.disconnect()
    flight?.controller.abort()
    for (const record of records.values()) release(record)
    records.clear()
    failures.clear()
  }
  if (signal?.aborted) dispose()
  else signal?.addEventListener('abort', dispose, { once: true })

  return Object.freeze({ observe, dispose })
}
