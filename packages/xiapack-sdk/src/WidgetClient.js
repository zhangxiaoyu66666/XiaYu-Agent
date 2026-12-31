/** Use the widget lifecycle of the enclosing XIAPACK iframe. */
export function createWidgetClient({ call, windowRef, signal } = {}) {
  const cancel = reason => call('widget.cancel', reason === undefined ? {} : { reason })
  const escape = event => {
    if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || event.keyCode === 229) return
    event.preventDefault()
    void cancel('escape').catch(() => {})
  }
  if (!signal?.aborted) {
    windowRef?.addEventListener('keydown', escape)
    const dispose = () => {
      windowRef?.removeEventListener('keydown', escape)
      windowRef?.removeEventListener('pagehide', dispose)
      signal?.removeEventListener('abort', dispose)
    }
    windowRef?.addEventListener('pagehide', dispose, { once: true })
    signal?.addEventListener('abort', dispose, { once: true })
  }
  return Object.freeze({
    context: () => call('widget.getContext'),
    /** @param {{insertText: string, cursorOffset?: number, replaceRange?: {from: number, to: number}, replaceScope?: 'caret' | 'block', companionDraft?: object[]}} proposal */
    submit: proposal => call('widget.submit', proposal),
    cancel,
  })
}
