import { findItem, pathKey } from "./astModel.js"
import { hydrateRangeIcons, selectedRangeIconSide, rangeIconChanges } from "./bopRangeIcons.js"
import { hydrateBlockSources } from "./bopSourceProjection.js"

export function createBopPresentationActions({ state, rpc, t, flush, onSprite, onLocalisation, onError }) {
  let pending

  function cancel() {
    const request = pending
    pending = undefined
    request?.abort()
  }

  async function run(action, { field, input } = {}) {
    if (pending || !state.current || state.current.readOnly || state.sourceOutOfSync || state.mode !== "visual") return
    const owner = state.current, bop = state.bops[state.activeBopIndex]
    if (!bop) return
    const selection = state.selection, bopKey = pathKey(bop.sourcePath)
    const abort = new AbortController(), { signal } = abort
    const current = () => pending === abort && !signal.aborted && state.current === owner && state.selection === selection
      && !state.sourceOutOfSync && state.mode === "visual" && pathKey(state.bops[state.activeBopIndex]?.sourcePath ?? []) === bopKey
    pending = abort

    try {
      await flush()
      if (!current()) return
      const balance = state.bops[state.activeBopIndex], item = findItem(balance, state.selection)
      const side = item.kind === "range" ? selectedRangeIconSide(balance, item, state.rangeIconSide) : item
      if (action === "localisation") {
        const key = field === "description" ? `${item.id}_desc` : item.id
        if (!item.id) return
        const result = await rpc.localisation.edit({ key, signal })
        if (current() && result?.applied) await onLocalisation(key)
      } else if (side) {
        const value = item.kind === "side" ? item.icon : item.iconsBySide?.get(side.id)?.[field]?.value
        const result = await rpc.gfx.pickSprite({ value, signal })
        if (current() && result?.name) await onSprite({ item, side, field, name: result.name, beforeValue: value, input })
      }
    } catch (error) {
      if (current()) onError(t(action === "localisation" ? "editLocalisationFailed" : "editIconFailed"), error)
    } finally {
      if (pending === abort) pending = undefined
    }
  }

  return { run, cancel }
}

export async function applyPickedBopSprite({ state, view, editField, applyBopChanges, projectSource }, { item, side, field, name, beforeValue, input }) {
  const bop = state.bops[state.activeBopIndex], current = findItem(bop, state.selection)
  if (current?.id !== item.id) return
  if (current.kind === "side" && field === "icon") {
    if (current.icon !== beforeValue || !input?.isConnected) return
    if (await editField("icon", name, "text", input)) view.setSideIconValue?.(input, name)
    return
  }
  if (current.kind !== "range" || current.iconsBySide?.get(side.id)?.[field]?.value !== beforeValue) return
  const owner = state.current, before = owner.content, selection = state.selection
  const nodes = owner.sourceNodes ?? (await projectSource(owner)).sourceNodes
  if (state.current !== owner || owner.content !== before || state.selection !== selection) return
  const changes = rangeIconChanges(before, nodes, { sourcePath: current.sourcePath, bop, side: side.id, phase: field, value: name })
  if (!changes.length || !await applyBopChanges(changes) || state.current !== owner) return
  const active = state.bops[state.activeBopIndex], updated = findItem(active, pathKey(current.sourcePath))
  if (updated?.kind !== 'range') return
  hydrateBlockSources(updated, owner.content, owner.sourceNodes)
  hydrateRangeIcons(updated, active, owner.content, owner.sourceNodes)
  state.status = ""
  view.refreshArtwork(state, { axis: true, scripts: true })
}
