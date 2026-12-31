// Capture cancellation inside this sandbox. No parent or sibling window access.
export function createPreviewOverlayClient(windowRef, call) {
  let gestureId
  function clearPreviewOverlay(id) {
    if (gestureId === id) release()
    return call('hoi4.gui.clearPreviewOverlay', { gestureId: id })
  }
  function cancel() {
    if (gestureId !== undefined) void clearPreviewOverlay(gestureId).catch(() => {})
  }
  function key(event) {
    if (event.key === 'Escape') cancel()
  }
  function release() {
    if (gestureId === undefined) return
    gestureId = undefined
    windowRef.removeEventListener('pointercancel', cancel, true)
    windowRef.removeEventListener('blur', cancel)
    windowRef.removeEventListener('keydown', key, true)
  }
  function setPreviewOverlay(overlay) {
    if (gestureId === undefined && typeof overlay?.gestureId === 'string') {
      windowRef.addEventListener('pointercancel', cancel, true)
      windowRef.addEventListener('blur', cancel)
      windowRef.addEventListener('keydown', key, true)
    }
    if (typeof overlay?.gestureId === 'string') gestureId = overlay.gestureId
    return call('hoi4.gui.setPreviewOverlay', overlay)
  }
  return { setPreviewOverlay, clearPreviewOverlay, cancel }
}
