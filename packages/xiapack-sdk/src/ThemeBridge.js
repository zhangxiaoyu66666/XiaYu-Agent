// Executed by the trusted sandbox bootstrap, before extension code. Keep this
// function self-contained: the host serializes it into opaque-origin frames.
export function createXiapackThemeTarget({ identity, initialTheme, styles = '', windowRef = window, target = windowRef.parent }) {
  const channel = 'xiapack-host-theme-v1'
  const root = windowRef.document.documentElement
  const stylesheet = windowRef.document.createElement('style')
  stylesheet.dataset.xiapackFluentFoundation = 'true'
  stylesheet.textContent = styles
  windowRef.document.head.append(stylesheet)
  let disposed = false
  function apply(theme) {
    if (!theme || !['light', 'dark'].includes(theme.colorScheme)) return false
    root.dataset.theme = String(theme.theme || '').slice(0, 128)
    root.dataset.colorScheme = theme.colorScheme
    root.dataset.xiapackHostTheme = 'true'
    root.style.colorScheme = theme.colorScheme
    for (const [property, value] of Object.entries(theme.properties || {}).slice(0, 160)) {
      if (/^--[a-zA-Z][\w-]{0,100}$/.test(property) && typeof value === 'string' && value.length <= 4096) root.style.setProperty(property, value)
    }
    root.dispatchEvent(new windowRef.CustomEvent('xiapack-theme-change', {detail:{theme:root.dataset.theme,colorScheme:theme.colorScheme}}))
    return true
  }
  function receive(event) {
    const message = event.data
    if (disposed || event.source !== target || message?.channel !== channel || message.type !== 'theme'
      || message.instanceId !== identity.instanceId || message.generation !== identity.generation) return false
    return apply(message.theme)
  }
  function dispose() {
    disposed = true
    windowRef.removeEventListener('message', receive)
    windowRef.removeEventListener('pagehide', dispose)
  }
  apply(initialTheme)
  windowRef.addEventListener('message', receive)
  windowRef.addEventListener('pagehide', dispose, {once:true})
  target.postMessage({channel,type:'ready',...identity}, '*')
  return {dispose}
}

// Shared Fluent foundation for native semantic controls in sandboxed editors.
// Plugins can add domain layout; state colours come from the application theme.
export const XIAPACK_FLUENT_CONTROL_STYLES = `
:root {font:13px/1.45 "Segoe UI Variable","Segoe UI",sans-serif;color:var(--ink);background:var(--panel)}
:where(button,input,textarea,select) {font:inherit;color:var(--control-ink);box-sizing:border-box}
:where(button,input:not([type=checkbox],[type=radio],[type=range],[type=file]),textarea,select) {
  appearance:none;min-height:32px;border:1px solid var(--line-strong);border-radius:6px;background:var(--field-bg);padding:5px 10px}
:where(button,select) {cursor:pointer}
:where(button,input,textarea,select):hover:not(:disabled) {border-color:var(--accent)}
:where(button):hover:not(:disabled) {background:color-mix(in srgb,var(--accent) 8%,var(--field-bg))}
:where(button):active:not(:disabled) {background:color-mix(in srgb,var(--accent) 14%,var(--field-bg))}
:where(button,input,textarea,select):focus-visible {outline:2px solid var(--accent);outline-offset:2px}
:where(button,input,textarea,select):disabled {cursor:default;color:var(--colorNeutralForegroundDisabled);background:var(--colorNeutralBackgroundDisabled);border-color:var(--colorNeutralStrokeDisabled)}
:where(input,textarea,select):user-invalid,[aria-invalid=true] {border-color:var(--danger)}
* {scrollbar-width:thin;scrollbar-color:var(--line-strong) transparent}
`
