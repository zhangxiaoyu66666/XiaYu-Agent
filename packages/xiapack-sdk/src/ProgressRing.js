import { escapeHtml } from './HtmlEscape.js'

// One Fluent ring for template-based views and incrementally updated controls.
// The owning status/Toast supplies accessible text; the animation is decorative.
export function renderProgressRing({ className = "" } = {}) {
  const extra = className ? ` ${escapeHtml(className)}` : ""
  return `<span class="fluent-loading-ring${extra}" aria-hidden="true"><span class="fluent-loading-ring-tail"></span></span>`
}

export function createProgressRingElement(document, options) {
  const template = document.createElement("template")
  template.innerHTML = renderProgressRing(options)
  return template.content.firstElementChild
}

// An owner can contain other independent tasks. Only touch its own ring, and
// keep that node mounted when the task reports another progress update.
export function syncProgressRing(host, active, options) {
  if (!host?.ownerDocument) return
  const ring = host.querySelector(":scope > .fluent-loading-ring")
  if (!active) {
    ring?.remove()
    return
  }
  if (ring) return ring
  const next = createProgressRingElement(host.ownerDocument, options)
  host.prepend(next)
  return next
}

// Inline status slots also occur inside buttons, table cells and <small>.
// Keep their text as text, including translations with user-supplied values.
export function renderProgressLabel(label, active = true) {
  if (!active) return escapeHtml(label)
  return `<span class="fluent-progress-label" role="status" aria-busy="true">${renderProgressRing()}<span>${escapeHtml(label)}</span></span>`
}

export function syncProgressLabel(host, label, active = true) {
  if (!host) return
  const text = String(label ?? "")
  if (!active || !host.ownerDocument) {
    if (host.firstElementChild || host.textContent !== text) host.textContent = text
    return
  }
  const current = host.querySelector(":scope > .fluent-progress-label")
  if (!current) host.innerHTML = renderProgressLabel(text)
  else if (current.lastElementChild.textContent !== text) current.lastElementChild.textContent = text
}
