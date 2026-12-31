import { resolveBopSnapshot } from "./bopSnapshot.js"
import { diagnoseSourceFile, inspectSourceFile } from "./sourceIntelligence.js"

// One trace per open. Never include paths, source, labels or RPC payloads.
let openingSequence = 0
export function traceBopOpening() {
  const id = `${performance.timeOrigin}-${++openingSequence}`
  const start = performance.now()
  return (stage, outcome = "ok") => console.debug("[bop] open", {
    id, stage, outcome, elapsedMs: Math.round(performance.now() - start),
  })
}

export function traceOpeningRpc(rpc, trace) {
  return async (method, params) => {
    trace(method, "start")
    try {
      const result = await rpc(method, params)
      trace(method)
      return result
    } catch (error) {
      trace(method, String(error?.message).startsWith("XIAPACK_RPC_TIMEOUT") ? "timeout" : "failed")
      throw error
    }
  }
}

export async function parseOpeningDraft({ rpc, owner, current, preview, trace }) {
  // Undo or a host edit can replace the draft while the parser is reading it.
  while (current()) {
    const content = owner.content
    preview()
    trace("source-visible")
    let result
    try {
      result = await resolveBopSnapshot(rpc, { ...owner, ast: null })
    } catch (error) {
      if (current() && owner.content !== content) continue
      throw error
    }
    if (!current()) return null
    if (owner.content !== content) continue
    return result
  }
  return null
}

export async function loadOpeningDetails({
  state, rpc, labels, view, t, current, trace, report, embedded,
}) {
  const { file, content } = state.current
  async function loadLabelsAndReport() {
    const changed = await labels.load({ isCurrent: current, request: rpc })
    if (!current()) return
    if (changed.size) view.patchLocalisationLabels?.(state, changed)
    view.updateDirty?.(state)
    if (!report) return
    try {
      await report(current, rpc)
    } catch {
      if (!current()) return
      trace("object-report", "failed")
      state.status ||= t("reportFailed")
      view.updateDirty?.(state)
    }
  }
  async function loadDiagnostics() {
    const [diagnostics, inspection] = await Promise.all([
      diagnoseSourceFile(rpc, file).catch(() => []),
      inspectSourceFile(rpc, file, 0).catch(() => null),
    ])
    if (!current() || state.current.content !== content) return
    state.sourceDiagnostics = diagnostics
    state.sourceInspection = inspection
  }
  await Promise.all([loadLabelsAndReport(), embedded ? undefined : loadDiagnostics()])
}
