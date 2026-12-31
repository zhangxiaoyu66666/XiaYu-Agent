// Literal inline markers shared by the game preview and extension labels.
// Localisation lookup, dynamic conditions and custom colours stay project-owned.
export function localisationIconTokenToIcon(token) {
  const raw = String(token ?? '').trim().replace(/^£+/, '')
  if (!raw) return ''
  return raw.startsWith('GFX_') ? raw : 'GFX_' + raw
}

export function matchInlineIcon(text, index) {
  return text.slice(index).match(/^£([A-Za-z0-9_.:-]+)(\|\d+)?/)
}

export function matchInlineColor(text, index) {
  return text.slice(index).match(/^§(?:\[([A-Za-z0-9_.:-]+)\]|(.))/)
}

/** Inline display only. Keep the original value for authoring and round trips. */
export function localisationInlineParts(value) {
  const source = String(value ?? '')
  const parts = []
  let start = 0, code
  function flush(end) {
    if (end > start) parts.push({ text: source.slice(start, end), code })
  }
  for (let i = 0; i < source.length; i++) {
    const icon = source[i] === '£' && matchInlineIcon(source, i)
    const color = source[i] === '§' && matchInlineColor(source, i)
    if (!icon && !color) continue
    flush(i)
    if (icon) parts.push({ sprite: localisationIconTokenToIcon(icon[1]), token: icon[0] })
    else code = color[2] === '!' ? undefined : color[1] ?? color[2]
    start = i + (icon || color)[0].length
    i = start - 1
  }
  flush(source.length)
  return parts
}

export { applyLocalisationPresentation } from './LocalisationPresentationDom.js'
