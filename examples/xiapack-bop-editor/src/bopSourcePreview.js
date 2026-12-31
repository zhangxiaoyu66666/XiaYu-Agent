// Only the temporary display is incremental. The document and editor always
// receive the complete host draft, including its original line endings.
export function createSourcePreview(container, onRead = () => {}) {
  const doc = container.ownerDocument
  const win = doc.defaultView
  const preview = doc.createElement("pre")
  preview.className = "source-preview"
  preview.tabIndex = 0
  preview.hidden = true
  container.prepend(preview)
  let source = "", offset = 0, frame = null, edit = null

  function append(lines) {
    const start = offset
    const limit = Math.min(source.length, start + 16384)
    while (offset < limit && lines > 0) {
      const c = source.charCodeAt(offset++)
      if (c === 13 && source.charCodeAt(offset) === 10) offset++
      if (c === 10 || c === 13) lines--
    }
    if (offset > start) preview.append(source.slice(start, offset))
  }

  function schedule() {
    if (frame !== null || offset >= source.length || !win.requestAnimationFrame) return
    frame = win.requestAnimationFrame(() => {
      frame = null
      if (preview.hidden || !preview.isConnected || !preview.clientHeight) return
      const height = preview.clientHeight
      if (preview.scrollHeight - preview.scrollTop > height * 2) return
      const lineHeight = parseFloat(win.getComputedStyle(preview).lineHeight) || 18
      append(Math.max(4, Math.ceil(height / lineHeight)))
      schedule()
    })
  }

  const resize = win.ResizeObserver && new win.ResizeObserver(schedule)
  preview.addEventListener("scroll", () => {
    if (preview.scrollTop > 0) onRead()
    schedule()
  }, { passive: true })
  preview.addEventListener("focus", () => {
    onRead()
    edit?.()
  })

  function hide() {
    if (frame !== null) win.cancelAnimationFrame(frame)
    edit = null
    frame = null
    resize?.disconnect()
    preview.hidden = true
    preview.replaceChildren()
    source = ""
    offset = 0
  }

  function show(value) {
    if (!preview.hidden && source === value) { schedule(); return }
    hide()
    source = value
    preview.hidden = false
    append(4)
    preview.scrollTop = 0
    resize?.observe(preview)
    // A callback scheduled here runs before paint. Wait one frame so the
    // first four lines can be painted before measuring the viewport.
    if (win.requestAnimationFrame && offset < source.length) {
      frame = win.requestAnimationFrame(() => { frame = null; schedule() })
    }
  }

  function whileMounting(value, fallback) {
    show(value)
    // Only materialize the full fallback if the reader wants to edit before
    // the host control arrives. Never copy a partial preview into the draft.
    edit = () => {
      fallback()
      container.querySelector("[data-script-fallback]")?.focus()
    }
    if (doc.activeElement === preview) edit()
  }

  return { show, hide, whileMounting, dispose() { hide(); preview.remove() } }
}
