import { mountXiapackVirtualList } from './VirtualList.js'

export function mountXiapackVirtualTree(viewport, {
  items = [], key, renderRow, updateRow, expandedKeys = [], onExpandedChange, ...options
}) {
  if (typeof key !== 'function' || typeof renderRow !== 'function') throw TypeError('XIAPACK_VIRTUAL_TREE_OPTIONS_INVALID')
  const expanded = new Set(Array.from(expandedKeys, String))
  let byKey = new Map()
  let visible = []
  let activeKey

  function project(roots) {
    const stack = [{ nodes: roots, index: 0, depth: 1, parent: null }]
    const result = []
    const indexed = new Map()
    while (stack.length) {
      const frame = stack.at(-1)
      if (frame.index === frame.nodes.length) { stack.pop(); continue }
      const node = frame.nodes[frame.index++]
      const id = String(key(node))
      if (indexed.has(id)) throw Error('XIAPACK_VIRTUAL_TREE_DUPLICATE_KEY')
      const hasChildren = Boolean(node.hasChildren || node.children?.length)
      const isExpanded = hasChildren && expanded.has(id)
      const item = { id, node, hasChildren, expanded: isExpanded, depth: frame.depth,
        parent: frame.parent, position: frame.index, setSize: frame.nodes.length, index: result.length }
      const previous = byKey.get(id)
      const stable = previous && Object.keys(item).every(name => previous[name] === item[name]) ? previous : item
      indexed.set(id, stable)
      result.push(stable)
      if (isExpanded && node.children?.length) {
        stack.push({ nodes: node.children, index: 0, depth: frame.depth + 1, parent: id })
      }
    }
    const focus = activeKey
    while (activeKey != null && !indexed.has(activeKey)) activeKey = byKey.get(activeKey)?.parent
    activeKey ??= result[0]?.id
    const document = viewport.ownerDocument
    const hadFocus = focus != null && list?.rowFor(focus)?.contains(document.activeElement)
    byKey = indexed
    visible = result
    return hadFocus && focus !== activeKey
  }

  function contextFor(item, context) {
    return { ...context, level: item.depth, expandable: item.hasChildren, expanded: item.expanded }
  }

  function describe(item, { row }) {
    row.tabIndex = item.id === activeKey ? 0 : -1
    row.setAttribute('aria-level', String(item.depth))
    row.setAttribute('aria-posinset', String(item.position))
    row.setAttribute('aria-setsize', String(item.setSize))
    if (item.hasChildren) row.setAttribute('aria-expanded', String(item.expanded))
    else row.removeAttribute('aria-expanded')
  }

  let list
  project(items)
  list = mountXiapackVirtualList(viewport, {
    ...options, items: visible, key: item => item.id, role: 'tree', itemRole: 'treeitem',
    pinnedKey: () => activeKey, configureRow: describe,
    renderRow: (item, context) => renderRow(item.node, contextFor(item, context)),
    updateRow: updateRow && ((element, item, context) => updateRow(element, item.node, contextFor(item, context))),
  })
  let disposed = false

  function select(key) {
    if (activeKey === key) return
    const previous = list.rowFor(activeKey)
    if (previous) previous.tabIndex = -1
    activeKey = key
    list.refreshRange()
    const next = list.rowFor(key)
    if (next) next.tabIndex = 0
  }

  function focus(key) {
    const id = String(key)
    if (disposed || !byKey.has(id)) return false
    select(id)
    list.reveal(id, { align: 'auto' })
    list.rowFor(id)?.focus({ preventScroll: true })
    return true
  }

  function update(roots) {
    if (disposed) return
    const restoreFocus = project(roots)
    items = roots
    list.update(visible)
    const activeRow = list.rowFor(activeKey)
    if (activeRow) activeRow.tabIndex = 0
    if (restoreFocus && activeKey != null) focus(activeKey)
  }

  function setExpanded(key, value) {
    const id = String(key)
    const item = byKey.get(id)
    if (disposed || !item?.hasChildren || item.expanded === value) return false
    if (value) expanded.add(id)
    else expanded.delete(id)
    update(items)
    onExpandedChange?.(id, value)
    return true
  }

  const handleFocus = event => {
    const id = event.target.closest?.('[data-xiapack-virtual-key]')?.dataset.xiapackVirtualKey
    if (byKey.has(id)) select(id)
  }
  const handleKey = event => {
    const item = byKey.get(event.target.dataset?.xiapackVirtualKey)
    if (!item || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    let destination
    switch (event.key) {
      case 'ArrowUp': destination = visible[item.index - 1]?.id; break
      case 'ArrowDown': destination = visible[item.index + 1]?.id; break
      case 'Home': destination = visible[0]?.id; break
      case 'End': destination = visible.at(-1)?.id; break
      case 'ArrowLeft':
        if (item.expanded) setExpanded(item.id, false)
        else destination = item.parent
        break
      case 'ArrowRight':
        if (item.hasChildren && !item.expanded) setExpanded(item.id, true)
        else if (item.expanded && visible[item.index + 1]?.parent === item.id) destination = visible[item.index + 1].id
        break
      default: return
    }
    event.preventDefault()
    if (destination != null) focus(destination)
  }
  list.element.addEventListener('focusin', handleFocus)
  list.element.addEventListener('keydown', handleKey)

  function dispose() {
    if (disposed) return
    disposed = true
    options.signal?.removeEventListener('abort', dispose)
    list.element.removeEventListener('focusin', handleFocus)
    list.element.removeEventListener('keydown', handleKey)
    list.dispose()
    expanded.clear()
    byKey.clear()
    visible = []
    items = []
  }
  if (options.signal?.aborted) dispose()
  else options.signal?.addEventListener('abort', dispose, { once: true })

  return Object.freeze({
    element: list.element, setExpanded, focus, update,
    setVisible: list.setVisible, dispose,
  })
}
