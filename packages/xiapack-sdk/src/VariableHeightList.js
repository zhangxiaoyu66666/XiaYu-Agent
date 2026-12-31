import { Virtualizer, defaultRangeExtractor, elementScroll, observeElementOffset, observeElementRect, observeWindowOffset, observeWindowRect, windowScroll } from "@tanstack/virtual-core"

// Variable-height, editable lists share this DOM adapter. Fixed-size icon grids
// keep their existing geometry; no domain state or source text lives here.
export function rangeWithFocusedItem(range, focusedIndex = -1) {
  const indexes = defaultRangeExtractor(range)
  if (focusedIndex >= 0 && focusedIndex < range.count && !indexes.includes(focusedIndex)) {
    indexes.push(focusedIndex)
    indexes.sort((a, b) => a - b)
  }
  return indexes
}

// Order both rows and grid cells around the active descendant. Inserting
// that node again, even under the same parent, can cancel IME composition.
export function orderAroundFocus(parent, nodes, focused) {
  const pivot = nodes.indexOf(focused)
  let before = pivot < 0 ? null : focused
  for (let i = pivot - 1; i >= 0; i--) {
    const node = nodes[i]
    if (node.parentNode !== parent || node.nextElementSibling !== before) parent.insertBefore(node, before)
    before = node
  }
  before = null
  for (let i = nodes.length - 1; i > pivot; i--) {
    const node = nodes[i]
    if (node.parentNode !== parent || node.nextElementSibling !== before) parent.insertBefore(node, before)
    before = node
  }
}

export function mountVariableHeightList({
  list, container, items, keyFor, createRow, updateRow, bindRow, bindRows, rowSelector, keyFromRow,
  getMargin = () => container.offsetTop, removeRow, canRender = () => true, measureElement,
  estimateSize = () => 60, gap = 8, overscan = 6, onRender = () => {},
  sharedViewport = false, keepFocusNeighbors = false, extent = container, pinnedIndexes, startTrace,
}) {
  const document = list.ownerDocument
  const window = document.defaultView
  let viewport = document.scrollingElement === list ? window : list
  const indexByKey = new Map(items.map((item, index) => [String(keyFor(item)), index]))
  const rows = new Map([...container.querySelectorAll(rowSelector)].map(row => [keyFromRow(row), row]))
  let frame = 0
  let disposed = false
  let suspended = false
  let focusIndex = -1
  let revealIndex = -1
  function rangeForViewport(range) {
    const indexes = rangeWithFocusedItem(range, focusIndex)
    if (keepFocusNeighbors && focusIndex >= 0) {
      for (const index of [focusIndex - 1, focusIndex + 1]) {
        if (index >= 0 && index < range.count && !indexes.includes(index)) indexes.push(index)
      }
    }
    for (const index of pinnedIndexes?.() ?? []) {
      if (index >= 0 && index < range.count && !indexes.includes(index)) indexes.push(index)
    }
    if (revealIndex >= 0 && revealIndex < range.count && !indexes.includes(revealIndex)) indexes.push(revealIndex)
    return indexes.sort((a, b) => a - b)
  }
  let rendering = false
  let measureAll = true
  const changedKeys = new Set()
  const schedule = () => {
    if (disposed || suspended || frame) return
    frame = window.requestAnimationFrame(() => { frame = 0; render() })
  }
  const virtualizer = new Virtualizer({
    count: items.length,
    getScrollElement: () => viewport,
    getItemKey: index => String(keyFor(items[index])),
    estimateSize, gap, overscan,
    scrollMargin: getMargin(), ...(measureElement && { measureElement }),
    initialOffset: list.scrollTop,
    observeElementRect: viewport === window ? observeWindowRect : observeElementRect,
    observeElementOffset: viewport === window ? observeWindowOffset : observeElementOffset,
    scrollToFn: viewport === window ? windowScroll : elementScroll,
    rangeExtractor: range => rangeForViewport(range),
    onChange: schedule,
    useAnimationFrameWithResizeObserver: true,
  })
  const cleanup = virtualizer._didMount()

  function updateFocus() {
    // A nested list can have the same keys. Pin the row owned by this
    // container, even if focus is inside a different list in that row.
    let row = document.activeElement?.closest?.(rowSelector)
    while (row && row.parentElement !== container) row = row.parentElement?.closest?.(rowSelector)
    const next = row ? indexByKey.get(keyFromRow(row)) ?? -1 : -1
    if (next === focusIndex) return
    focusIndex = next
    virtualizer.setOptions({ ...virtualizer.options, rangeExtractor: range => rangeForViewport(range) })
    schedule()
  }

  function render() {
    if (disposed || suspended || rendering || !list.isConnected) return
    if (!canRender()) {
      // Keep observing a temporarily hidden scroll host so revealing it can resume layout.
      virtualizer._willUpdate()
      return
    }
    rendering = true
    const started = performance.now()
    const finishTrace = startTrace?.("virtual-list.render", { total: items.length })
    let created = 0
    let removed = 0
    try {
      updateFocus()
      const margin = getMargin()
      if (margin !== virtualizer.options.scrollMargin) virtualizer.setOptions({ ...virtualizer.options, scrollMargin: margin })
      virtualizer._willUpdate()
      // Replacing a section can clamp and restore the shared pane's scrollTop
      // in one frame. The browser then sends no scroll event to the new list.
      const scrollTop = list.scrollTop
      if (sharedViewport && virtualizer.scrollOffset !== scrollTop) virtualizer.scrollOffset = scrollTop
      const total = virtualizer.getTotalSize()
      // Several independently sized groups can share a single scrolling pane.
      // TanStack clamps to the first/last row even outside that group.
      const outside = sharedViewport && (margin > scrollTop + list.clientHeight + 128 || margin + total < scrollTop - 128)
      const range = virtualizer.getVirtualItems()
      const visible = outside ? range.filter(item => item.index === revealIndex || (focusIndex >= 0 && Math.abs(item.index - focusIndex) <= 1)) : range
      const wanted = new Set(visible.map(item => String(item.key)))
      for (const [key, row] of rows) {
        if (!wanted.has(key)) { removeRow?.(row); row.remove(); rows.delete(key); removed++ }
      }
      if (extent.style.height !== `${total}px`) extent.style.height = `${total}px`
      const addedRows = []
      const measuredRows = []
      for (const item of visible) {
        const key = String(item.key)
        let row = rows.get(key)
        const isNew = !row
        const changed = changedKeys.delete(key)
        if (isNew) {
          row = createRow(items[item.index])
          rows.set(key, row)
          // Insert only new nodes, in source order. Moving a retained focused
          // contenteditable would lose its IME/selection in WebView2.
          const next = [...container.children].find(node => Number(node.dataset.index) > item.index)
          container.insertBefore(row, next ?? null)
          created++
        }
        else if (changed) updateRow?.(row, items[item.index])
        const moved = row.dataset.index !== String(item.index)
        if (moved) row.dataset.index = String(item.index)
        if (isNew || row.style.position !== "absolute") {
          row.style.position = "absolute"
          row.style.left = "0"
          row.style.right = "0"
        }
        const top = `${item.start - margin}px`
        if (row.style.top !== top) row.style.top = top
        if (isNew) addedRows.push(row)
        // ResizeObserver covers retained cells, including async images. Avoid
        // a synchronous layout read for every unchanged row on each scroll.
        if (measureAll || !sharedViewport || isNew || changed || moved) measuredRows.push(row)
      }
      if (keepFocusNeighbors) {
        // Reordering must not detach the row that owns the active IME session.
        const ordered = visible.map(item => rows.get(String(item.key)))
        const focused = rows.get(String(items[focusIndex] == null ? "" : keyFor(items[focusIndex])))
        orderAroundFocus(container, ordered, focused)
      }
      if (bindRows) { if (addedRows.length) bindRows(addedRows) }
      else if (bindRow) addedRows.forEach(bindRow)
      measuredRows.forEach(row => virtualizer.measureElement(row))
      measureAll = false
      if (removed || !sharedViewport) virtualizer.measureElement(null) // release detached rows
      onRender({ total: items.length, mounted: rows.size, created, removed, durationMs: performance.now() - started })
    } finally { finishTrace?.({ mounted: rows.size, created, removed }); rendering = false }
  }

  function reveal(key, { align = "center", offset = 0 } = {}) {
    const index = indexByKey.get(String(key))
    if (index === undefined || disposed) return false
    revealIndex = index
    virtualizer.setOptions({ ...virtualizer.options, rangeExtractor: range => rangeForViewport(range) })
    virtualizer.scrollToIndex(index, { align, behavior: "auto" })
    if (offset) virtualizer.scrollBy(offset, { behavior: "auto" })
    render()
    revealIndex = -1
    virtualizer.setOptions({ ...virtualizer.options, rangeExtractor: range => rangeForViewport(range) })
    schedule()
    return true
  }

  const focusChanged = () => { updateFocus(); schedule() }
  function listen() {
    if (sharedViewport) viewport.addEventListener("scroll", schedule, { passive: true })
    list.addEventListener("focusin", focusChanged)
    list.addEventListener("focusout", schedule)
  }
  function unlisten() {
    if (sharedViewport) viewport.removeEventListener("scroll", schedule)
    list.removeEventListener("focusin", focusChanged)
    list.removeEventListener("focusout", schedule)
  }
  listen()
  render()
  return {
    reveal, render, schedule,
    measureRow(row) {
      if (disposed || suspended || rows.get(keyFromRow(row)) !== row) return
      virtualizer.resizeItem(Number(row.dataset.index), row.offsetHeight)
      render()
    },
    changeViewport(next) {
      if (next === list || disposed) return
      unlisten()
      cleanup()
      measureAll = true
      list = next
      viewport = document.scrollingElement === list ? window : list
      virtualizer.scrollOffset = list.scrollTop
      virtualizer.setOptions({ ...virtualizer.options,
        observeElementRect: viewport === window ? observeWindowRect : observeElementRect,
        observeElementOffset: viewport === window ? observeWindowOffset : observeElementOffset,
        scrollToFn: viewport === window ? windowScroll : elementScroll,
      })
      if (!suspended) listen()
    },
    refreshRange() {
      virtualizer.setOptions({ ...virtualizer.options, rangeExtractor: range => rangeForViewport(range) })
      render()
    },
    resize(nextGap) {
      virtualizer.setOptions({ ...virtualizer.options, gap: nextGap })
      virtualizer.measure()
      measureAll = true
      render()
    },
    updateItems(nextItems, { changed = [] } = {}) {
      if (disposed) return
      for (const key of changed) if (rows.has(String(key))) changedKeys.add(String(key))
      items = nextItems
      indexByKey.clear()
      items.forEach((item, index) => indexByKey.set(String(keyFor(item)), index))
      // A replacement may have the same count but different keys (search or
      // responsive row grouping). Invalidate TanStack's measurement memo too.
      virtualizer.setOptions({ ...virtualizer.options, count: items.length,
        getItemKey: index => String(keyFor(items[index])) })
      render()
    },
    setVisible(visible, { release = false } = {}) {
      if (disposed || suspended === !visible) return
      suspended = !visible
      if (suspended) {
        if (frame) window.cancelAnimationFrame(frame)
        frame = 0
        unlisten()
        cleanup()
        if (release) {
          for (const row of rows.values()) { removeRow?.(row); row.remove() }
          rows.clear()
          changedKeys.clear()
          virtualizer.measureElement(null)
        }
      } else {
        measureAll = true
        virtualizer.scrollOffset = list.scrollTop
        listen()
        render()
      }
    },
    dispose() {
      if (disposed) return
      disposed = true
      if (frame) window.cancelAnimationFrame(frame)
      unlisten()
      cleanup()
      if (removeRow) rows.forEach(row => removeRow(row))
      rows.clear()
      changedKeys.clear()
    },
  }
}
