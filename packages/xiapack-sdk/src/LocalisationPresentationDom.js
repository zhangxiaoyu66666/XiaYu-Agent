const decorations = new WeakMap()

const presentationAttributes = [
  'data-localisation-status',
  'data-localisation-key',
  'data-localisation-fallback-locale',
  'data-localisation-badge',
  'data-localisation-field',
  'data-localisation-optional'
]

function setAttribute(element, name, value) {
  if (value) element.setAttribute(name, value)
  else element.removeAttribute(name)
}

function clearIndicator(state) {
  state.releaseTooltip?.()
  state.releaseTooltip = null
  state.indicator?.remove()
  state.indicator = null
  if (state.fieldHost && !state.fieldHost.querySelector(':scope > [data-localisation-indicator]')) {
    state.fieldHost.removeAttribute('data-localisation-field-host')
  }
}

function updateTitle(element, state, tooltip) {
  const current = element.getAttribute('title')
  // A caller may update its own title between presentation refreshes.
  if (state.ownedTitle === undefined || current !== state.ownedTitle) {
    state.originalTitle = current
  }
  if (tooltip) {
    element.setAttribute('title', tooltip)
    state.ownedTitle = tooltip
  } else {
    if (state.ownedTitle !== undefined && current === state.ownedTitle) {
      if (state.originalTitle === null) element.removeAttribute('title')
      else element.setAttribute('title', state.originalTitle)
    }
    state.ownedTitle = undefined
  }
}

function disabledOrReadonly(element) {
  return element?.disabled || element?.readOnly || element?.matches?.(':disabled, [disabled], [readonly], [contenteditable="false"]')
    || element?.closest?.('[aria-disabled="true"], [aria-readonly="true"]')
}

function eventBelongsTo(element, event) {
  return event.composedPath().includes(element) || element.contains(event.target)
}

function fieldValue(element) {
  return element.value ?? element.textContent
}

function bindField(element, state, fieldHost, bindTooltip) {
  const listen = Boolean(fieldHost && (state.presentation?.status !== 'exact' || state.presentation.tooltip)
    && !disabledOrReadonly(element) && !disabledOrReadonly(fieldHost))
  if (state.fieldHost === fieldHost && Boolean(state.detachField) === listen && state.bindTooltip === bindTooltip) return
  state.bindTooltip = bindTooltip
  clearIndicator(state)
  state.detachField?.()
  state.fieldHost = fieldHost
  state.detachField = null
  if (!listen) return

  let composing = false
  const compositionStart = event => {
    if (eventBelongsTo(element, event)) composing = true
  }
  const compositionEnd = event => {
    if (!eventBelongsTo(element, event)) return
    composing = false
    input(event)
  }
  const input = event => {
    if (composing || event.isComposing || !eventBelongsTo(element, event) ||
        disabledOrReadonly(element) || disabledOrReadonly(fieldHost) || disabledOrReadonly(event.target)) return
    // Preview input separately from the last published model. Undo can
    // return to it without a new catalogue lookup or a synthetic commit.
    const edited = fieldValue(element) !== state.baseline
    if (edited === state.edited) return
    state.edited = edited
    paint(element, state)
  }
  fieldHost.addEventListener('input', input)
  fieldHost.addEventListener('compositionstart', compositionStart)
  fieldHost.addEventListener('compositionend', compositionEnd)
  state.detachField = () => {
    fieldHost.removeEventListener('input', input)
    fieldHost.removeEventListener('compositionstart', compositionStart)
    fieldHost.removeEventListener('compositionend', compositionEnd)
  }
}

function updateIndicator(state, status) {
  if (!state.fieldHost || status !== 'fallback') {
    clearIndicator(state)
    return
  }
  if (state.indicator?.parentNode !== state.fieldHost) {
    clearIndicator(state)
    const indicator = state.fieldHost.ownerDocument.createElement('span')
    indicator.setAttribute('data-localisation-indicator', '')
    indicator.setAttribute('role', 'img')
    indicator.tabIndex = 0
    state.fieldHost.setAttribute('data-localisation-field-host', '')
    state.fieldHost.append(indicator)
    state.indicator = indicator
  }
  const tooltip = state.presentation.tooltip || state.presentation.badge
  state.indicator.setAttribute('aria-label', tooltip)
  state.indicator.setAttribute('data-localisation-tooltip', tooltip)
  if (state.bindTooltip) state.releaseTooltip ??= state.bindTooltip(state.indicator)
  else state.indicator.title = tooltip
}

/** Apply localisation metadata without altering the displayed or authored value. */
export function applyLocalisationPresentation(element, presentation, { fieldHost, optional = false, bindTooltip } = {}) {
  let state = decorations.get(element)
  if (element.hasAttribute('data-localisation-initial-title')) {
    if (!state) {
      state = { originalTitle: null, ownedTitle: element.getAttribute('title') }
      decorations.set(element, state)
    }
    element.removeAttribute('data-localisation-initial-title')
  }
  if (!presentation) {
    if (state) {
      bindField(element, state, undefined)
      updateTitle(element, state, '')
      decorations.delete(element)
    }
    for (const name of presentationAttributes) element.removeAttribute(name)
    return
  }

  if (!state) {
    state = { originalTitle: element.getAttribute('title') }
    decorations.set(element, state)
  }
  state.presentation = presentation
  state.optional = optional
  state.edited = false
  if (fieldHost) state.baseline = fieldValue(element)
  bindField(element, state, fieldHost, bindTooltip)
  paint(element, state)
}

function paint(element, state) {
  const { presentation, fieldHost, optional } = state
  const status = state.edited ? 'exact' : presentation.status
  element.setAttribute('data-localisation-status', status)
  element.setAttribute('data-localisation-key', presentation.key)
  setAttribute(element, 'data-localisation-fallback-locale', status === 'fallback' && presentation.resolvedLocale)
  setAttribute(element, 'data-localisation-badge', status === 'fallback' && presentation.badge)
  element.toggleAttribute('data-localisation-field', Boolean(fieldHost))
  element.toggleAttribute('data-localisation-optional', optional)
  updateTitle(element, state, state.edited ? '' : presentation.tooltip)
  updateIndicator(state, status)
}
