import { applyLocalisationPresentation } from '@xiadev/extension-sdk/localisation-inline'

export function bopLocalisationKeys(bops) {
  return [...new Set(bops.flatMap(bop => [bop.id, bop.leftSide, bop.rightSide,
    ...bop.ranges.map(range => range.id),
    ...bop.sides.flatMap(side => [side.id, ...side.ranges.map(range => range.id)]),
  ]).filter(Boolean))]
}

export function bopDecisionLocalisationKeys(state) {
  return [state.decisionLinks?.registration?.titleKey,
    ...(state.decisionLinks?.decisions ?? []).map(item => item.titleKey)].filter(Boolean)
}

export async function declareBopLocalisationKeys({ state, binding, locale, rpc, isCurrent }) {
  if (!binding || !locale) return
  const keys = bopLocalisationKeys(state.bops)
  for (let offset = 0; offset < keys.length; offset += 256) {
    const { targets = [] } = await rpc('hoi4.localisation.planWrite', { keys: keys.slice(offset, offset + 256), locale })
    if (!isCurrent()) return
    const bindings = targets.filter(target => target.file).map(({ file, locale, key }) => ({ file, locale, key }))
    if (bindings.length) await binding.declareKeys(bindings)
  }
}

export function createBopLocalisations({ state, rpc, locale, available, onError, strictPreview = false }) {
  let sequence = 0
  const requests = new Map()
  let watched = new Set()

  async function load({ keys = bopLocalisationKeys(state.bops), reset = true, isCurrent = available, request = rpc } = {}) {
    if (!isCurrent()) return new Set()
    if (reset) { state.localisations = {}; state.localisationPresentations = {}; state.gameLocalisations = {}; requests.clear(); watched = new Set() }
    state.localisationPresentations ??= {}
    state.gameLocalisations ??= {}
    const requestId = ++sequence
    for (const key of keys) requests.set(key, requestId)
    const updated = new Set()
    try {
      const targetLocale = locale()
      const previewKeys = strictPreview ? new Set(state.bops.flatMap(bop => [bop.id,
        ...bop.ranges.map(range => range.id), ...bop.sides.flatMap(side => side.ranges.map(range => range.id))])) : new Set()
      const exactKeys = keys.filter(key => previewKeys.has(key))
      const scope = { locale: targetLocale, ...(reset ? { watch: true } : {}) }
      const [result, game] = await Promise.all([
        request('hoi4.localisation.readDisplay', { ...scope, keys, includePresentation: true }),
        exactKeys.length ? request('hoi4.localisation.readDisplay', { locale: targetLocale, keys: exactKeys, exact: true })
          .catch(error => { if (isCurrent()) onError(error); return { values: [] } }) : null,
      ])
      if (!isCurrent()) return updated
      if (reset && requestId === sequence) watched = new Set(keys)
      const values = new Map((result.values || []).map(entry => [entry.key, entry.resolvedValue ?? entry.value]))
      const presentations = new Map((result.presentations || []).map(item => [item.key, item]))
      const gameValues = new Map((game?.values || []).map(entry => [entry.key, entry.resolvedValue ?? entry.value]))
      for (const key of keys) {
        if (requests.get(key) !== requestId) continue
        const label = key.toLowerCase(), value = values.get(key)
        const presentation = presentations.get(key)
        if (state.localisations[label] !== value || JSON.stringify(state.localisationPresentations[label]) !== JSON.stringify(presentation)) updated.add(label)
        if (value == null) delete state.localisations[label]
        else state.localisations[label] = value
        if (presentation) state.localisationPresentations[label] = presentation
        else delete state.localisationPresentations[label]
        if (previewKeys.has(key)) {
          const strict = gameValues.get(key)
          if (strict !== state.gameLocalisations[label]) updated.add(label)
          if (strict == null) delete state.gameLocalisations[label]
          else state.gameLocalisations[label] = strict
        }
      }
    } catch (error) {
      if (isCurrent()) onError(error)
    }
    return updated
  }

  async function refreshChanged(keys, reset, patch) {
    const owner = state.current
    const changedKeys = new Set(keys)
    const changedLabels = bopLocalisationKeys(state.bops).filter(key => changedKeys.has(key))
    const decisionLabels = bopDecisionLocalisationKeys(state).filter(key => changedKeys.has(key))
    if (!changedLabels.length && !decisionLabels.length) return
    // Labels belong to the open document and its keys, independently of source input revisions.
    const isCurrent = () => available() && state.current === owner
    const accepted = changedLabels.length ? await load({ keys: changedLabels, reset, isCurrent }) : new Set()
    if (!isCurrent()) return
    if (decisionLabels.length) {
      for (const key of await load({ keys: decisionLabels, reset: false, isCurrent })) accepted.add(key)
    }
    if (isCurrent() && (reset || accepted.size)) patch(reset ? undefined : accepted)
  }

  return { load, refreshChanged, isWatched: key => watched.has(key), dispose() { requests.clear(); watched.clear() } }
}

export function displayName(state, key) {
  const raw = String(key ?? '')
  return state.localisations?.[raw.toLocaleLowerCase()] ?? raw
}

export function choiceLabel(state, id) {
  const name = displayName(state, id)
  return name === id ? name : `${name} · ${id}`
}

export function decorateBopLabels(state, regions, keys) {
  for (const region of regions.filter(Boolean)) {
    for (const label of region.querySelectorAll('[data-bop-localisation-key]')) {
      const key = label.dataset.bopLocalisationKey
      const normalized = key.toLowerCase()
      if (keys && !keys.has(normalized)) continue
      const value = label.localName === 'fluent-option' ? choiceLabel(state, key) : displayName(state, key)
      if (key && label.textContent !== value) label.textContent = value
      applyLocalisationPresentation(label, state.localisationPresentations?.[normalized] ?? null)
      const id = label.nextElementSibling
      if (id?.hasAttribute('data-raw-id')) id.hidden = !value || value === key
    }
  }
}

export function decorateBopPicker(state, picker) {
  for (const option of picker.querySelectorAll('fluent-option')) {
    const bop = state.bops[Number(option.getAttribute('value'))]
    applyLocalisationPresentation(option, state.localisationPresentations?.[bop?.id?.toLowerCase()] ?? null)
  }
  const selected = state.bops[state.activeBopIndex]
  applyLocalisationPresentation(picker, state.localisationPresentations?.[selected?.id?.toLowerCase()] ?? null)
}
