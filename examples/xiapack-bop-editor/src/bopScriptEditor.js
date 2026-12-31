export function createBopScriptControls({ scriptUi, handlers, supportsScriptFieldAi }) {
  const controls = new Map()

  function update(container, { value, block, objectId, label, readOnly, preview }) {
    const fallback = container.querySelector("[data-script-fallback]")
    fallback.readOnly = readOnly
    const entry = controls.get(container)
    if (entry) {
      entry.readOnly = readOnly
      entry.control?.setReadOnly(readOnly)
      if (entry.value !== value) {
        entry.value = value
        entry.control?.setValue(value)
      }
      if (entry.control) return
    }
    function showFallback() {
      preview?.hide()
      const latest = controls.get(container)?.value ?? value
      if (fallback.value !== latest) fallback.value = latest
      fallback.hidden = false
    }
    if (!scriptUi || !container.isConnected) return showFallback()
    if (preview && (!entry || fallback.hidden)) {
      fallback.hidden = true
      preview.whileMounting(value, showFallback)
    } else showFallback()
    if (entry) return

    const abort = new AbortController()
    const mount = container.querySelector("[data-script-control]")
    const current = { abort, value, readOnly, pending: null, block, container }
    controls.set(container, current)
    void scriptUi.mountScriptEditor(mount, {
      value, readOnly, label, field: block || "source", objectId, objectKind: "balance_of_power",
      kind: block === "modifier" ? "modifier" : block ? "effect" : "syntax", signal: abort.signal,
      expand: true, fieldAi: Boolean(block && supportsScriptFieldAi),
      onChange(next, details) {
        if (!container.isConnected || current.readOnly) return
        if (block) {
          current.pending = next === current.value ? null : next
          if (details?.source === "dialog") void commit(current)
        } else { current.value = next; handlers.editSource(next) }
      },
      onBlur: () => { void commit(current) },
      onError: handlers.scriptEditorError,
    }).then(control => {
      if (abort.signal.aborted) return
      current.control = control
      control.setValue(current.value)
      control.setReadOnly(current.readOnly)
      preview?.hide()
      fallback.hidden = true
      mount.hidden = false
    }).catch(error => {
      if (abort.signal.aborted || controls.get(container) !== current) return
      showFallback()
      controls.delete(container)
      handlers.scriptEditorError(error)
    })
  }

  async function commit(entry) {
    if (entry.inFlight) await entry.inFlight
    if (entry.pending === null || entry.readOnly || !entry.container.isConnected || entry.control?.isComposing()) return false
    const next = entry.pending
    entry.pending = null
    const inFlight = Promise.resolve(handlers.editBlock(entry.block, next, entry.container))
    entry.inFlight = inFlight
    try {
      if (await inFlight === false) {
        entry.pending ??= next
        return false
      }
      entry.value = next
      return true
    } finally {
      if (entry.inFlight === inFlight) entry.inFlight = null
    }
  }

  async function flush() {
    for (const entry of controls.values()) await commit(entry)
    return [...controls.values()].every(entry => entry.pending === null && !entry.control?.isComposing())
  }

  function reset() {
    for (const entry of controls.values()) entry.pending = null
  }

  function release(scope) {
    for (const [container, entry] of controls) {
      if (scope && !scope.contains(container)) continue
      entry.abort.abort()
      controls.delete(container)
      const fallback = container.querySelector("[data-script-fallback]")
      if (fallback) fallback.hidden = false
      const mount = container.querySelector("[data-script-control]")
      if (mount) mount.hidden = true
    }
  }

  function noteSourceInput(container, value) {
    const entry = controls.get(container)
    if (entry && !entry.control && !entry.readOnly) entry.value = value
  }

  return { update, flush, reset, release, noteSourceInput, setInvalid(container, value) { controls.get(container)?.control?.setInvalid(value) } }
}
