export function createXiapackPagedTable({ loadPage, onPage, signal, historyLimit = 32 }) {
  if (typeof loadPage !== 'function' || typeof onPage !== 'function' || !Number.isSafeInteger(historyLimit) || historyLimit < 0) {
    throw TypeError('XIAPACK_PAGED_TABLE_OPTIONS_INVALID')
  }
  let query
  let startCursor = null
  let nextCursor = null
  const history = []
  let hasPage = false
  let flight
  let disposed = false

  function load(cursor, direction) {
    const request = { controller: new AbortController(), direction }
    const currentQuery = query
    flight = request
    request.promise = Promise.resolve().then(async () => {
      const { signal } = request.controller
      if (signal.aborted) return false
      let page
      try { page = await loadPage({ query: currentQuery, cursor, signal }) }
      catch (error) { if (signal.aborted) return false; throw error }
      if (signal.aborted) return false
      if (!Array.isArray(page?.items) || page.nextCursor === undefined || (cursor !== null && page.nextCursor === cursor)) {
        throw Error('XIAPACK_PAGE_INVALID')
      }
      onPage(page)
      if (flight === request) {
        if (direction === 'next' && hasPage && historyLimit) {
          history.push(startCursor)
          if (history.length > historyLimit) history.shift()
        } else if (direction === 'previous') history.pop()
        startCursor = cursor
        nextCursor = page.nextCursor
        hasPage = true
      }
      return true
    }).finally(() => { if (flight === request) flight = undefined })
    return request.promise
  }

  function reset(nextQuery) {
    if (disposed) return Promise.resolve(false)
    flight?.controller.abort()
    query = nextQuery
    startCursor = null
    nextCursor = null
    history.length = 0
    hasPage = false
    return load(null, 'reset')
  }

  function turn(direction) {
    if (disposed) return Promise.resolve(false)
    if (flight) return flight.direction === direction || flight.direction === 'reset' ? flight.promise : Promise.resolve(false)
    if (direction === 'previous') return history.length ? load(history.at(-1), direction) : Promise.resolve(false)
    return hasPage && nextCursor === null ? Promise.resolve(false) : load(nextCursor, direction)
  }

  function dispose() {
    if (disposed) return
    disposed = true
    flight?.controller.abort()
    flight = undefined
    query = undefined
    history.length = 0
    signal?.removeEventListener('abort', dispose)
  }
  if (signal?.aborted) dispose()
  else signal?.addEventListener('abort', dispose, { once: true })

  return Object.freeze({
    reset,
    next: () => turn('next'),
    previous: () => turn('previous'),
    get hasNext() { return !disposed && hasPage && nextCursor !== null },
    get hasPrevious() { return !disposed && history.length > 0 },
    get loading() { return Boolean(flight) },
    dispose,
  })
}
