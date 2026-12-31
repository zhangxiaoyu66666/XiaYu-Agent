import { findItem, pathKey } from "./astModel.js"
import { loadOpeningDetails, parseOpeningDraft, traceBopOpening, traceOpeningRpc } from "./bopOpening.js"
import { applyBlockSchemaEdits } from '@xiadev/extension-sdk'
import { bopAddress, projectBopSchema } from './bopSchema.js'
import { createView } from "./view.js"
import { createBopViewHistory } from "./bopViewHistory.js"
import { bopScalarFields, validateBopScalarField } from "./bopScalarFields.js"
import { createBopDecisionLinks } from './bopDecisionLinks.js'
import { bopDecisionLocalisationKeys, bopLocalisationKeys, createBopLocalisations, declareBopLocalisationKeys } from './bopLocalisations.js'
import { applyPickedBopSprite, createBopPresentationActions } from "./bopPresentationActions.js"
import { hydrateRangeIcons } from "./bopRangeIcons.js"
import { allBopRanges, loadBopSnapshot, restoreBopSource, validateBopSource } from "./bopSourceProjection.js"

export function createApp({ rpc, translator, supportsEmbeddedScriptEditor = false, supportsScriptFieldAi = false,
  decisionFeatures = [], presentation = {}, projectLanguage, viewFactory = createView }) {
  const { t } = translator
  let documentBinding,disposed=false
  const unwatchLocalisation = rpc.onLocalisationChanged?.(({ keys }) => { void refreshLocalisationLabels(keys) })
  let displayLocale = projectLanguage?.displayLocale
  let targetLocale = projectLanguage?.targetLocale
  const unwatchLanguage = rpc.onProjectLanguageChanged?.(language => {
    if (targetLocale !== language.targetLocale) {
      targetLocale = language.targetLocale
      if (state.current) void declareLocalisationKeys(state.current, documentBinding).catch(showUpdateFailure)
    }
    if (displayLocale === language.displayLocale) return
    displayLocale = language.displayLocale
    if (state.current) void refreshLocalisationLabels([...bopLocalisationKeys(state.bops), ...bopDecisionLocalisationKeys(state)], true)
  })
  const state = {
    files: [],
    filteredFiles: [],
    current: null,
    bops: [],
    activeBopIndex: 0,
    previewSides: {},
    rangeIconSide: "",
    selection: "overview",
    mode: "visual",
    dirty: false,
    saving: false,
    sourceOutOfSync: false,
    localisations: {}, localisationPresentations: {}, gameLocalisations: {},
    status: "",
    scanRequestId: "",
    sourceDiagnostics: [],
    sourceInspection: null,
  }
  const view = viewFactory({
    t: Object.assign((key, params) => translator.t(key, params), { locale: translator.locale }),
    scriptUi: supportsEmbeddedScriptEditor ? rpc.ui : null,
    supportsScriptFieldAi,
    presentation,
    gfxPreviewApi: presentation.preview && rpc.gfx,
    gamePreviewApi: presentation.gamePreview && rpc.gui,
    handlers: {
      refreshFiles: () => void refreshFiles(),
      search,
      openFile: (file) => void openFile(file),
      selectBop,
      previewSide,
      decisionAction: (...args) => decisionLinks.action(...args),
      setMode,
      selectItem,
      editField,
      editBlock,
      authorPresentation: (...args) => presentationActions.run(...args),
      selectRangeIconSide(side) {
        presentationActions.cancel()
        state.rangeIconSide = side
        view.refreshArtwork(state)
      },
      scriptEditorError(error, { action = "mount" } = {}) {
        if (action === "mount") state.status = t("scriptEditorFailed")
        else if (action === "expand") state.status = t("scriptDialogFailed")
        else if (action === "inspect") state.status = t("scriptInspectionFailed")
        else state.status = t("scriptIntelligenceFailed")
        console.warn("[bop] script editor", action, String(error?.message || "").split(":")[0])
        view.updateDirty(state)
      },
      validateDocument,
      editSource,
      navigateViewport: () => viewHistory.navigate(),
    },
  })
  const viewHistory = createBopViewHistory(state, view)
  const labels = createBopLocalisations({ state, rpc, strictPreview: Boolean(presentation.gamePreview && rpc.gui),
    locale: () => displayLocale || (translator.locale.toLowerCase().startsWith("zh") ? "l_simp_chinese" : "l_english"),
    available: () => !disposed,
    onError: error => { state.status = t('localisationFailed', { error: error.message }) },
  })
  const decisionApi = decisionFeatures.includes('hoi4.decisions.listCategory')
    && decisionFeatures.includes('hoi4.decisions.cancelCategory') && {
      ...rpc.decisions, create: decisionFeatures.includes('hoi4.decisions.create') ? rpc.decisions.create : undefined,
    }
  const decisionLinks = createBopDecisionLinks({ api: decisionApi, rpc, state, view,
    loadLabels: async (keys, isCurrent) => {
      const changed = await labels.load({ keys, reset: false, isCurrent })
      if (isCurrent() && changed.size) view.patchLocalisationLabels?.(state, changed)
    },
    flush: flushInput,
  })
  const presentationActions = createBopPresentationActions({
    state, rpc, t, flush: flushInput,
    onSprite: selection => {
      if (!documentBinding.isApplyingHistory) return applyPickedBopSprite({ state, view, editField,
        applyBopChanges, projectSource: owner => projectBopSchema(rpc, owner) }, selection)
    }, onLocalisation: key => {
      if (!labels.isWatched(key)) return refreshLocalisationLabels([key])
    },
    onError(status, error) {
      state.status = status
      console.warn("[bop] presentation", String(error?.message || "").split(":")[0])
      view.updateDirty(state)
    },
  })

  async function flushInput() {
    if (await view.flushScripts?.() === false) throw Error('XIAPACK_SCRIPT_EDITOR_INPUT_PENDING')
    await pendingFields
    await documentBinding.flush()
  }

  async function start(options = {}) {
    const file = String(options.file ?? "").replaceAll("\\", "/").replace(/^\/+/, "")
    if (file) {
      state.files = [{ file }]
      state.filteredFiles = state.files
      view.setSingleFileMode(true)
      renderFiles()
      const draft = options.documentDraft
      if (!draft || (draft.documentId == null && !draft.readOnly && !draft.candidatePreview)) throw Error("XIAPACK_DOCUMENT_SESSION_REQUIRED")
      await openFile(file,options.documentDraft)
      return
    }
    view.setSingleFileMode(false)
    await refreshFiles()
  }

  async function refreshFiles() {
    if(disposed)return
    const previous=state.scanRequestId,requestId=crypto.randomUUID()
    state.scanRequestId=requestId
    if (previous) await cancelScan(previous)
    const isCurrent=()=>!disposed&&state.scanRequestId===requestId
    if(!isCurrent())return
    view.setBusy(true)
    view.setFileStatus(t("loadingFiles"), true)
    try {
      let cursor = ""
      const files = []
      do {
        const page = await rpc("project.listFiles", {
          cursor,
          limit: 500,
          requestId,
        })
        if(!isCurrent())return
        files.push(...page.items)
        cursor = page.nextCursor || ""
      } while (cursor)
      state.files = files
      state.filteredFiles = files
      renderFiles()
    } catch (error) {
      if(isCurrent())view.setFileStatus(t("openFailed", { error: error.message }))
    } finally {
      if(isCurrent()){state.scanRequestId = "";view.setBusy(false)}
    }
  }

  function search(query) {
    const normalized = String(query).trim().toLocaleLowerCase()
    state.filteredFiles = normalized
      ? state.files.filter((file) => file.file.toLocaleLowerCase().includes(normalized))
      : state.files
    renderFiles()
  }

  function renderFiles() {
    const message = state.files.length ? t("filesCount", { count: state.files.length }) : t("noFiles")
    view.renderFiles(state.filteredFiles, state.current?.file, message)
  }

  async function openFile(file,documentDraft) {
    view.setFileStatus(t("loadingFiles"), true)
    const trace = traceBopOpening()
    const request = traceOpeningRpc(rpc, trace)
    const owner = documentDraft && { ...documentDraft, file, readOnly: Boolean(documentDraft.readOnly || documentDraft.candidatePreview) }
    const current = () => !disposed && state.current === owner
    try {
      if(!documentDraft){await rpc('host.openDocument',{file});return}
      documentBinding?.dispose()
      state.current = owner
      state.localisations = {}; state.localisationPresentations = {}; state.gameLocalisations = {}
      state.sourceDiagnostics = []
      state.sourceInspection = null
      loadSnapshot([])
      documentBinding=!owner.readOnly ? rpc.bindDocument({document:documentDraft,onChanged:restoreHostDocument,viewHistory,
        onState:value=>{
          if (!current()) return
          if (value.documentId != null) state.current.documentId = value.documentId
          if (value.revision != null) state.current.revision = value.revision
          state.dirty=value.dirty;view.updateDirty(state)
        },onError:showUpdateFailure,
        onFlush: async () => {
          if (await view.flushScripts?.() === false) throw Error("XIAPACK_SCRIPT_EDITOR_INPUT_PENDING")
          await pendingFields
          return !globalThis.document.querySelector('[data-field][aria-invalid="true"], [data-effect-block][aria-invalid="true"]')
        },
        onReset: async ({ acceptedDocument }) => {
          if (acceptedDocument) {
            owner.content = acceptedDocument.content
            await validateDocument()
          }
          view.resetScripts?.(); view.applyDocumentChanges(state, [],{resetInputs:true}); for (const input of globalThis.document.querySelectorAll('[data-field][aria-invalid="true"]')) view.updateAfterFieldEdit(state, input, '')
        },
      }) : null
      const loaded = await parseOpeningDraft({
        rpc: request, owner, current, trace, preview: () => view.showOpeningSource?.(state),
      })
      if (!current() || !loaded) return
      owner.ast = loaded.snapshot.ast
      owner.sourceNodes = loaded.snapshot.sourceNodes
      loadSnapshot(loaded.bops)
      const occurrences = new Map()
      for (const bop of state.bops) {
        const sourceOccurrence = occurrences.get(bop.id) || 0
        bop.objectKey = documentBinding?.objectKey('balance_of_power', { id: bop.id, sourceOccurrence })
        occurrences.set(bop.id, sourceOccurrence + 1)
      }
      if (documentBinding) {
        const bindings = state.bops.map(bop => ({ documentId: owner.documentId, objectKind: 'balance_of_power', objectKey: bop.objectKey }))
        for (let offset = 0; offset < bindings.length && current(); offset += 256) await documentBinding.declareKeys(bindings.slice(offset, offset + 256))
        if (!current()) return
      }
      renderFiles()
      view.showFile(state)
      trace("editor-visible")
      decisionLinks.refresh()
      view.setFileStatus(t("ready"))
      void declareLocalisationKeys(owner, documentBinding).catch(showUpdateFailure)
    } catch (error) {
      if(disposed || (documentDraft && !current()))return
      trace("open", "failed")
      if(documentDraft){
        state.mode='source'
        state.sourceOutOfSync=true
        state.status=t("openFailed", { error: error.message })
        view.showFile(state)
      }
      view.setFileStatus(t("openFailed", { error: error.message }))
      return
    }
    await loadOpeningDetails({
      state, rpc: request, labels, view, t, current, trace, embedded: supportsEmbeddedScriptEditor,
      report: owner.readOnly ? null : (isCurrent, query) => isCurrent() && syncHostSelection(query),
    }).catch(() => {
      if (!current()) return
      trace("details", "failed")
      state.status ||= t("reportFailed")
      view.updateDirty?.(state)
    })
  }

  function loadSnapshot(bops) {
    resetPresentationSelection()
    loadBopSnapshot(state, bops)
  }

  async function selectBop(index) {
    if (!Number.isInteger(index) || !state.bops[index] || index === state.activeBopIndex) return
    const owner = state.current
    if (await view.flushScripts?.() === false) { view.syncPicker?.(state); return }
    if (owner !== state.current || disposed || !state.bops[index]) return
    viewHistory.navigate()
    resetPresentationSelection()
    state.activeBopIndex = index
    state.previewSides = {}
    state.selection = "overview"
    void syncHostSelection()
    view.renderVisual(state)
    decisionLinks.refresh()
  }

  async function previewSide(role, key) {
    const bop = state.bops[state.activeBopIndex]
    if (!['left', 'right'].includes(role) || !bop?.sides.some(side => pathKey(side.sourcePath) === key)) return
    if (await view.flushScripts?.() === false) { view.resetPreviewSide?.(state, role); return }
    if (disposed || bop !== state.bops[state.activeBopIndex]) return
    viewHistory.navigate()
    resetPresentationSelection()
    state.previewSides = { ...state.previewSides, [role]: key }
    state.selection = 'overview'
    view.renderVisual(state)
    view.focusPreviewSide?.(role)
  }

  async function setMode(mode) {
    if (mode !== "visual" && mode !== "source") return
    const owner = state.current
    if (mode === state.mode || await view.flushScripts?.() === false || owner !== state.current || disposed) return
    if (mode === 'source' && documentBinding) {
      try { await documentBinding.declareKeys([{ documentId: owner.documentId }]) }
      catch (error) { showUpdateFailure(error); return }
      if (owner !== state.current || disposed) return
    }
    viewHistory.navigate()
    presentationActions.cancel()
    state.mode = mode
    view.renderMode(state)
    decisionLinks.refresh()
  }

  async function selectItem(selection) {
    const owner = state.current
    if (await view.flushScripts?.() === false) return
    if (owner !== state.current || disposed) return
    viewHistory.navigate()
    resetPresentationSelection()
    state.selection = selection || "overview"
    view.renderVisual(state)
  }

  let pendingFields = Promise.resolve()

  function applyBopChanges(edits) {
    const owner = state.current, binding = documentBinding
    const current = () => !disposed && owner === state.current && binding === documentBinding && !binding?.isApplyingHistory
    const operation = pendingFields.then(async () => {
      if (!binding || !current() || state.sourceOutOfSync) return false
      const before = owner.content, revision = owner.revision, oldAst = owner.ast, oldNodes = owner.sourceNodes
      const planned = await projectBopSchema(rpc, owner, edits)
      if (!current() || owner.content !== before || owner.revision !== revision) return false
      if (!planned.edits?.length) return true
      owner.content = applyBlockSchemaEdits(before, planned.edits)
      owner.sourceNodes = planned.sourceNodes
      owner.ast = planned.ast
      const candidate = owner.content
      try {
        await binding.update({ coordinateSystem: 'utf16', edits: planned.edits })
      } catch (error) {
        if (owner.content === candidate) { owner.content = before; owner.ast = oldAst; owner.sourceNodes = oldNodes }
        throw error
      }
      return current()
    })
    pendingFields = operation.catch(() => {})
    return operation
  }

  async function editField(property, value, kind, input) {
    if(!documentBinding||documentBinding.isApplyingHistory||state.sourceOutOfSync)return
    const bop = state.bops[state.activeBopIndex]
    const item = findItem(bop, state.selection)
    const error = validateBopScalarField(t, property, value, kind, item)
    if (error) {
      view.updateAfterFieldEdit(state, input, error)
      return
    }
    try {
      const literal = String(value).trim()
      const change = !literal && ['decisionCategory', 'icon'].includes(property) ? { kind: 'remove' }
        : { kind: 'scalar', value: literal }
      if (!await applyBopChanges([{ path: [...bopAddress(item.sourcePath), { key: bopScalarFields[property] }], change }])) return false
      const active = state.bops[state.activeBopIndex]
      const updated = findItem(active, pathKey(item.sourcePath))
      if (updated?.kind === item.kind) updated[property] = literal
      if (item.kind === "side" && property === "id") {
        for (const range of allBopRanges(active)) hydrateRangeIcons(range, active, state.current.content, state.current.sourceNodes)
      }
      state.status = ""
      view.updateAfterFieldEdit(state, input, "")
      if (property === 'decisionCategory') decisionLinks.refresh()
      return true
    } catch (error) {
      view.updateAfterFieldEdit(state, input, error.message)
    }
  }

  async function editBlock(block, value, input) {
    if(!documentBinding||documentBinding.isApplyingHistory||state.sourceOutOfSync)return false
    const bop = state.bops[state.activeBopIndex]
    const item = findItem(bop, state.selection)
    if (!item?.scriptFields?.includes(block)) return false
    try {
      if (!await applyBopChanges([{ path: [...bopAddress(item.sourcePath), { key: block }],
        change: { kind: 'block', body: String(value) } }])) return false
      const active = state.bops[state.activeBopIndex]
      const updated = findItem(active, pathKey(item.sourcePath))
      if (updated?.blockSources) updated.blockSources[block] = String(value)
      if (item.kind === "range" && (block === "on_activate" || block === "on_deactivate")) {
        if (updated?.kind === 'range') hydrateRangeIcons(updated, active, state.current.content, state.current.sourceNodes)
        view.refreshArtwork?.(state, { axis: true })
      }
      state.status = ""
      view.updateAfterBlockEdit(state, input, "")
      return true
    } catch (error) {
      view.updateAfterBlockEdit(state, input, error.message)
      return false
    }
  }

  function resetPresentationSelection() {
    presentationActions.cancel()
    state.rangeIconSide = ""
  }

  async function validateDocument() {
    await validateBopSource({ state, rpc, view, documentBinding, t, decisionLinks })
  }

  function editSource(content) {
    if(!documentBinding||documentBinding.isApplyingHistory)return
    const before = state.current.content
    state.current.content = content
    state.sourceOutOfSync = true
    decisionLinks.refresh()
    state.status = ""
    view.updateDirty(state)
    syncHostDocument(before)
  }

  function restoreHostDocument(document, { publishSource, historyView }) {
    const owner = state.current
    publishSource(() => {
      restoreBopSource({ state, view, documentBinding, document, owner, location: historyView?.() })
      decisionLinks.refresh()
    })
  }

  function refreshLocalisationLabels(keys, reset = false) {
    return labels.refreshChanged(keys, reset, changed => view.patchLocalisationLabels(state, changed))
  }

  function declareLocalisationKeys(owner, binding) {
    const locale = targetLocale
    return declareBopLocalisationKeys({ state, binding, locale, rpc,
      isCurrent: () => !disposed && state.current === owner && binding === documentBinding && targetLocale === locale })
  }

  function syncHostDocument(before) {
    if (!state.current) return
    void documentBinding.updateSource(before, state.current.content).catch(showUpdateFailure)
  }

  function showUpdateFailure(error) {
    if(disposed)return
    state.status=t('updateFailed',{error:error.message})
    view.updateDirty(state)
  }

  function cancelScan(requestId){return rpc('project.cancelList',{requestId}).catch(()=>{})}

  async function syncHostSelection(request = rpc) {
    const bop = state.bops[state.activeBopIndex]
    if (!bop) return
    await request("host.setSelection", {
      id: bop.id,
      kind: "hoi4.bop",
      providerId: "dev.example.hoi4-bop-editor.provider",
    }).catch(() => {})
  }

  function runCommand(commandId) {
    if (commandId !== "dev.example.hoi4-bop-editor.open") return false
    if (!state.current) void refreshFiles()
    return true
  }

  async function exportCurrentSource() {
    if (await view.flushScripts?.() === false) throw Error("XIAPACK_EXPORT_SOURCE_INVALID")
    if (!state.current?.content && state.files[0]?.file) {
      const file=state.files[0].file,snapshot=await rpc('project.readText',{file})
      return {content:snapshot.content,suggestedName:file.split('/').at(-1)}
    }
    if (!state.current?.content) throw new Error("XIAPACK_EXPORT_SOURCE_REQUIRED")
    return {
      content: state.current.content,
      suggestedName: String(state.current.file || "balance-of-power.txt").split("/").at(-1),
    }
  }

  return { exportCurrentSource, runCommand, start, state,dispose:()=>{
    if(disposed)return
    disposed=true;decisionLinks.dispose();labels.dispose();documentBinding?.dispose();unwatchLocalisation?.();unwatchLanguage?.()
    presentationActions.cancel()
    view.dispose?.()
    if(state.scanRequestId)void cancelScan(state.scanRequestId)
    state.scanRequestId=''
  } }
}
