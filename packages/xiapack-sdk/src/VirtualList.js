import { mountVariableHeightList } from './VariableHeightList.js'

export function mountXiapackVirtualList(viewport, {
  items = [], key, renderRow, updateRow, estimateSize = 36, overscan = 4, gap = 0,
  role = 'list', itemRole = 'listitem', label, signal, pinnedKey, configureRow,
}) {
  const document = viewport?.ownerDocument
  if (!viewport?.isConnected || !document?.defaultView?.ResizeObserver || typeof key !== 'function'
    || typeof renderRow !== 'function' || !Number.isFinite(estimateSize) || estimateSize <= 0
    || !Number.isSafeInteger(overscan) || overscan < 0 || !Number.isFinite(gap) || gap < 0) {
    throw TypeError('XIAPACK_VIRTUAL_LIST_OPTIONS_INVALID')
  }
  signal?.throwIfAborted()
  const rows = new Map()
  const rowSelector = '[data-xiapack-virtual-key]'
  const element = document.createElement('div')
  element.setAttribute('role', role)
  if (label) element.setAttribute('aria-label', label)
  element.style.cssText = 'position:relative;min-width:0;overflow-anchor:none'

  function index(values) {
    const entries = new Map()
    values.forEach((item, index) => {
      const id = String(key(item))
      if (entries.has(id)) throw Error('XIAPACK_VIRTUAL_LIST_DUPLICATE_KEY')
      entries.set(id, { id, index, item })
    })
    return entries
  }
  let entries = index(items)
  let disposed = false

  function render(row, record, entry) {
    record.controller?.abort()
    record.controller = new AbortController()
    const context = rowContext(row, record, entry)
    configureRow?.(entry.item, context)
    row.replaceChildren(renderRow(entry.item, context))
    record.entry = entry
  }

  function rowContext(row, record, entry) {
    return { row, key: entry.id, index: entry.index, signal: record.controller.signal }
  }

  function createRow(entry) {
    const row = document.createElement('div')
    const record = { row }
    row.dataset.xiapackVirtualKey = entry.id
    row.setAttribute('role', itemRole)
    render(row, record, entry)
    rows.set(entry.id, record)
    return row
  }

  function patch(row, entry) {
    const record = rows.get(entry.id)
    if (!updateRow && !row.contains(document.activeElement)) return render(row, record, entry)
    const context = rowContext(row, record, entry)
    configureRow?.(entry.item, context)
    if (updateRow) {
      updateRow(row.firstElementChild, entry.item, context)
      record.entry = entry
    }
  }

  function updateFocusedRow(event) {
    const row = event.target.closest?.(rowSelector)
    const record = row && rows.get(row.dataset.xiapackVirtualKey)
    if (!record || updateRow) return
    queueMicrotask(() => {
      const next = entries.get(record.entry.id)
      if (!disposed && rows.get(record.entry.id) === record && !row.contains(document.activeElement) && next
        && (next.item !== record.entry.item || next.index !== record.entry.index)) render(row, record, next)
    })
  }

  viewport.append(element)
  element.addEventListener('focusout', updateFocusedRow)
  const layout = mountVariableHeightList({
    list: viewport, container: element, items: [...entries.values()], keyFor: entry => entry.id,
    createRow, updateRow: patch, rowSelector, keyFromRow: row => row.dataset.xiapackVirtualKey,
    removeRow(row) {
      const id = row.dataset.xiapackVirtualKey
      rows.get(id)?.controller.abort()
      rows.delete(id)
    },
    getMargin: () => element.getBoundingClientRect().top + viewport.scrollTop
      - viewport.getBoundingClientRect().top - viewport.clientTop,
    canRender: () => viewport.clientHeight > 0,
    estimateSize: () => estimateSize, gap, overscan, sharedViewport: true, keepFocusNeighbors: true,
    pinnedIndexes: () => {
      const pinned = entries.get(String(pinnedKey?.()))
      return pinned ? [pinned.index] : []
    },
  })

  function dispose() {
    if (disposed) return
    disposed = true
    signal?.removeEventListener('abort', dispose)
    element.removeEventListener('focusout', updateFocusedRow)
    layout.dispose()
    element.remove()
    entries.clear()
  }
  if (signal?.aborted) dispose()
  else signal?.addEventListener('abort', dispose, { once: true })

  return Object.freeze({
    element,
    rowFor: key => rows.get(String(key))?.row,
    update(values) {
      if (disposed) return
      entries = index(values)
      const changed = []
      for (const [id, { entry }] of rows) {
        const next = entries.get(id)
        if (next && (next.item !== entry.item || next.index !== entry.index)) changed.push(id)
      }
      layout.updateItems([...entries.values()], { changed })
    },
    refreshRange: layout.refreshRange,
    setVisible: visible => layout.setVisible(visible, { release: true }),
    reveal: layout.reveal,
    dispose,
  })
}
