import { createPreviewOverlayClient } from './PreviewOverlay.js'
import frameRole from '../schemas/xiapack/frame-role.schema.json' with { type: 'json' }
import debugLogs from '../schemas/xiapack/debug-logs.json' with { type: 'json' }
export const XIAPACK_DEBUG_LOGS = Object.freeze(debugLogs)
import { bindXiapackDocument } from './DocumentBinding.js'
import { createXiapackCommandBridge, XIAPACK_COMMAND_CANCEL, XIAPACK_COMMAND_RUN, XIAPACK_RPC_CHANNEL } from './CommandBridge.js'
import { createXiapackUiAutomationTarget, XIAPACK_UI_CHANNEL } from './UiAutomationTarget.js'
import { createXiapackProviderBridge } from './ProviderBridge.js'
export { localisationInlineParts } from './LocalisationInline.js'
export {documentAffectedObjectBindings} from './DocumentSourceEdits.js'
export {createDocumentViewHistory} from './DocumentViewHistory.js'
export { createXiapackTaskQueue } from './TaskQueue.js'
export { createXiapackPagedTable } from './PagedTable.js'
export { createXiapackThumbnailObserver } from './ThumbnailObserver.js'
export { mountXiapackVirtualList } from './VirtualList.js'
export { mountXiapackVirtualTree } from './VirtualTree.js'
import { createWidgetClient } from "./WidgetClient.js"
import { createXiapackScriptEditorClient } from "./ScriptEditorClient.js"
import { createXiapackRpcRequests } from './RpcRequests.js'

const CHANNEL = XIAPACK_RPC_CHANNEL

/**
 * @typedef {{documentId: number, revision: number, contentVersion: number, savedRevision: number, dirty: boolean}} XiapackWorkingTextVersion
 * @typedef {{file: string, content: string, bytes: number, fingerprint: string, format: object, sourceLayer: "project"|"parent"|"dlc"|"game", writable: boolean, objects: object[], ast?: object, document?: XiapackWorkingTextVersion, navigationHandle?: string}} XiapackProjectTextSnapshot
 * @typedef {XiapackWorkingTextVersion & {file: string, content: string, ownerScope: object, sourceFingerprint: string, inheritedSource: boolean}} XiapackEditorDocument
 * @typedef {{game: string, extensionId: string, version: string, language: string, projectLanguage: object, editorId: string, file: string, fileKind: string, persistenceProfile: string, sourceSnapshot: object | null, supportsScriptEditor?: boolean, supportsEmbeddedScriptEditor?: boolean, supportsScriptFieldAi?: boolean, supportsLocalisationEditor?: boolean, supportsGfxSpritePicker?: boolean, supportsGfxSpritePreviews?: boolean, supportsGameGuiPreview?: boolean, supportsScriptedGuiPreview?: boolean, countryContent?: object, navigationHandle?: string, documentDraft: XiapackEditorDocument | {file: string, content: string, readOnly: boolean, candidatePreview: boolean} | null}} XiapackEditorContext
 * @typedef {{blobHandle:string,bytes:number,sha256:string}} XiapackBlobRef
 * @typedef {import('../types/hoi4').XiapackGuiControlPatch} XiapackGuiControlPatch
 * @typedef {{controls?:Record<string,XiapackGuiControlPatch>,dynamicLists?:Record<string,Array<Record<string,XiapackGuiControlPatch>>>}} XiapackGuiPreviewViewModel
 * @typedef {{flags?: Record<string, boolean>, variables?: Record<string, number|string>, arrays?: Record<string, Array<number|string>>}} XiapackGuiPreviewState
 * @typedef {{state?: XiapackGuiPreviewState, scriptedGui?: {file: string, id: string}, start?: {control: string, event?: 'click'|'right_click'|'control_click'|'shift_click'|'alt_click'}}} XiapackScriptedGuiPreview
 * @typedef {{file: string, window: string, viewModel?: XiapackGuiPreviewViewModel}} XiapackGuiPreviewLayer
 * @typedef {{file: string, window: string, parentWindowToken?: string, parentWindowName?: string, decisionCategory?: {file:string,id:string}, label?: string, objectKey?: string, context?: {tag?: string, date?: string}, bindings?: Array<{control: string, text?: string, sprite?: string}>, runtime?: XiapackScriptedGuiPreview, mode?: "plugin-driven", viewModel?: XiapackGuiPreviewViewModel}|{mode:"plugin-driven",layers:XiapackGuiPreviewLayer[],label?:string,objectKey?:string,context?:{tag?:string,date?:string}}} XiapackGameGuiPreviewTarget
 * @typedef {import('../types/hoi4').XiapackDisplayRead} XiapackDisplayRead
 * @typedef {import('../types/hoi4').XiapackLocalisationValue} XiapackLocalisationValue
 * @typedef {import('../types/hoi4').XiapackLocalisationResult} XiapackLocalisationResult
 * @typedef {import('../types/hoi4').XiapackLocalisationChange} XiapackLocalisationChange
 * @typedef {{value: string, kind?: 'syntax' | 'effect' | 'trigger' | 'modifier' | 'ai_weight' | 'scripted_localisation', field?: string, label?: string, objectKind?: string, objectId?: string, startLine?: number, selection?: {anchor: number, head: number}, fieldAi?: boolean}} XiapackScriptEditorOptions
 * @typedef {Omit<XiapackScriptEditorOptions, 'selection'> & {expand?: boolean, readOnly?: boolean, signal?: AbortSignal, onChange?: (value: string, details?: {source: 'input' | 'dialog'}) => void, onBlur?: (value: string) => void, onError?: (error: Error, details?: {action: string}) => void}} XiapackEmbeddedScriptEditorOptions
 * @typedef {{getValue: () => string, setValue: (value: string) => void, setReadOnly: (value: boolean) => void, setInvalid: (value: boolean) => void, focus: () => void, isComposing: () => boolean, dispose: () => void}} XiapackEmbeddedScriptEditor
 */

export const XIAPACK_HOI4_DIALECT_VALIDATION_MODES = Object.freeze({
  hostAst: "host-ast",
  structural: "structural",
})

export const XIAPACK_BINARY_LIMITS = Object.freeze({
  chunkBytes: 1024 * 1024,
  draftBytes: 16 * 1024 * 1024,
  readableFileBytes: 64 * 1024 * 1024,
})

export const XIAPACK_HOI4_SOURCE_RPC_LIMITS = Object.freeze({
  "hoi4.source.inspect": Object.freeze({
    requestsPerMinute: 60,
    burst: 10,
    timeoutMs: 3_000,
    responseBytes: 256 * 1024,
  }),
  "hoi4.source.diagnostics": Object.freeze({
    requestsPerMinute: 10,
    burst: 2,
    timeoutMs: 10_000,
    responseBytes: 512 * 1024,
    maximumItems: 200,
  }),
  "hoi4.catalog.query": Object.freeze({
    requestsPerMinute: 30,
    burst: 5,
    timeoutMs: 5_000,
    responseBytes: 512 * 1024,
    maximumItems: 100,
  }),
})

export function createXiapackRpcClient({
  target = globalThis.parent,
  windowRef = globalThis.window,
  timeoutMs = 30_000,
  identity = globalThis.__XIAPACK_INSTANCE__,
  idPrefix = "xiapack",
} = {}) {
  if (!identity?.instanceId || !Number.isInteger(identity?.generation)) {
    throw new Error("XIAPACK_RPC_IDENTITY_MISSING")
  }
  const role = identity.role ?? 'view'
  if (!frameRole.enum.includes(role)) throw Error("XIAPACK_RPC_ROLE_INVALID")
  const widgetLifetime = identity.role === "widget" ? new AbortController() : null
  const listeners = new Map()
  const requests = createXiapackRpcRequests({ send, idPrefix, timeoutMs })
  let disposed = false
  let requestedLocalisationWatch = false
  const uiAutomation=createXiapackUiAutomationTarget({windowRef,target,identity})
  const commandBridge = createXiapackCommandBridge({ identity, send })
  const providerBridge = createXiapackProviderBridge({ identity, call: (method, params, options) => call(method, params, options), on })

  function send(message) {
    const packet = { channel: CHANNEL, instanceId: identity.instanceId, generation: identity.generation, ...message }
    if (message.method === 'hoi4.map.publishColors') {
      const transfers = [message.params?.packedStates, message.params?.packedProvinces]
        .map(table => table?.colors?.buffer).filter(Boolean)
      if (transfers.length) return target.postMessage(packet, '*', [...new Set(transfers)])
    }
    target.postMessage(packet, '*')
  }

  function onMessage(event) {
    if (event.source !== target) return
    const message = event.data
    if(message?.channel===XIAPACK_UI_CHANNEL){void uiAutomation.handle(event);return}
    if (!message || message.channel !== CHANNEL) return
    if (message.instanceId !== identity.instanceId || Number(message.generation) !== identity.generation) return
    if (message.method === XIAPACK_COMMAND_RUN || message.method === XIAPACK_COMMAND_CANCEL) {
      void commandBridge.handle(message)
      if (identity.role === 'command') return
    }
    if (message.type === "event") {
      const params = message.params === undefined ? {} : message.params
      listeners.get(message.method)?.forEach((listener) => listener(params))
      return
    }
    if (message.type === "response") requests.respond(message)
  }

  windowRef.addEventListener("pagehide", dispose, { once: true })
  windowRef.addEventListener("message", onMessage)

  function request(method, params, waitForUser = false, signal) {
    if (method === 'hoi4.localisation.readDisplay' && params?.watch === true) requestedLocalisationWatch = true
    return requests.request(method, params, { waitForUser, signal })
  }

  const call = (method, params = {}, { signal } = {}) => request(method, params, false, signal)

  function read(method, { signal, ...params } = {}) {
    return call(method, params, { signal })
  }

  function userOperation(method, { signal, ...params } = {}) {
    return request(method, params, true, signal)
  }

  function readOptional(method, options) {
    // Provider reads use the request envelope for cancellation. Dialog and
    // source hosts also accept a method-scoped cancellation receipt.
    if (identity.role !== 'provider') return requestWithSignal(method, options)
    return read(method, options).catch(error => {
      if (options?.signal?.aborted) return null
      throw error
    })
  }

  function on(method, listener) {
    if (disposed) throw Error('XIAPACK_RPC_DISPOSED')
    const entries = listeners.get(method) ?? new Set()
    entries.add(listener)
    listeners.set(method, entries)
    return () => entries.delete(listener)
  }

  function onDocumentChanged(listener, { objectKeys, localisationKeys } = {}) {
    if (!objectKeys && !localisationKeys) return on("document.changed", listener)
    const objects = new Set(objectKeys), labels = new Set(localisationKeys?.map(key => key.toLowerCase()))
    return on("document.changed", change => {
      const affected = (change.affected ?? []).filter(effect => objects.has(effect.objectKey) || objects.has(effect.previousObjectKey))
      const localisationEntries = (change.localisationEntries ?? []).filter(entry => labels.has(String(entry.key).toLowerCase()))
      if (affected.length || localisationEntries.length) listener({ ...change, affected, localisationEntries })
    })
  }

  const overlay = createPreviewOverlayClient(windowRef, call)
  const editor = Object.freeze({
    /** @type {() => Promise<XiapackEditorContext>} */
    context: () => call("host.getContext"),
    previewContext: () => call('host.getPreviewContext'),
    openDocument: (file) => call('host.openDocument', {file}),
    onLaunch: listener => on('editor.launched', listener),
    /** @param {{handle: string, line?: number, column?: number} | {editorId: string}} target */
    navigate: (target) => call('host.navigate', target),
    workspaceEditors: () => call('host.listWorkspaceEditors', {}),
    /** @param {string} handle */
    openWorkspace: handle => call('host.navigate', { handle, view: 'workspace' }),
    updateDocument: (draft) => call("host.updateDocument", draft),
    bindDocumentKeys: declaration => call('host.bindDocumentKeys', declaration),
    setSelection: (selection) => call("host.setSelection", selection),
    requestSave: () => call("host.requestSave"),
    onChanged: onDocumentChanged,
    onInputBoundary: listener => on('document.inputBoundary', listener),
    completeInputBoundary: result => call('host.completeDocumentInputBoundary', result),
    onSaveReceipt: (listener) => on("persistence.receipt", listener),
    bindDocument: options => bindXiapackDocument({ ...options, editor }),
  })

  const persistence = Object.freeze({
    updateDraft: (draft) => call("host.updateDocument", draft),
    requestSave: () => call("host.requestSave"),
    onReceipt: (listener) => on("persistence.receipt", listener),
  })

  function readProjectText(input, options = {}) {
    const query = typeof input === 'string' ? { ...options, file: input } : input
    return read("project.readText", query)
  }

  /** Parse candidate text using the same file's grammar as the host. */
  function parseProjectDocument(file, content, options) {
    return call('hoi4.clausewitz.parse', { file, content, projectGrammar: true }, options)
  }

  const project = Object.freeze({
    readText: readProjectText,
    listFiles: options => read("project.listFiles", options),
    readBinary: (input, options = {}) => read("project.readBinary", typeof input === 'string' ? { ...options, file: input } : input),
    parseDocument: parseProjectDocument,
    projectBlocks: ({ file, content, validatorId, edits, selection, signal }) =>
      call('hoi4.clausewitz.parse', { file, content, projectGrammar: true, blockSchema: { validatorId, edits, ...(selection && { selection }) } }, { signal }),
    createOverrides: options => userOperation('project.createOverrides', options),
    createOverride: options => userOperation('project.createOverride', options),
  })
  const draft = Object.freeze({
    proposeBatch: options => request("draft.proposeBatch", options, true),
    stageBatch: options => userOperation('draft.stageBatch', options),
  })
  /** @param {XiapackDisplayRead} query @returns {Promise<XiapackLocalisationResult>} */
  function readLocalisationDisplay(query) { return read('hoi4.localisation.readDisplay', query) }
  /** @param {(event: XiapackLocalisationChange) => void} listener */
  const onLocalisationChanged = listener => on('localisation.changed', listener)
  const hoi4 = Object.freeze({
    environment: Object.freeze({ info: options => read('hoi4.environment.info', options) }),
    history: Object.freeze({ project: options => read('hoi4.history.project', options),
      projectBatch: options => read('hoi4.history.projectBatch', options) }),
    references: Object.freeze({ query: options => read('hoi4.references.query', options) }),
    objects: Object.freeze({ create: options => userOperation('hoi4.objects.create', options) }),
    runtime: Object.freeze({
      step: options => requestWithSignal('hoi4.runtime.step', options),
    }),
    debug: Object.freeze({
      readLogs: options => readOptional('hoi4.debug.readLogs', options),
      inspectSave: ({ onProgress, ...options } = {}) => {
        if (!onProgress) return requestWithSignal('hoi4.debug.inspectSave', options, true)
        const progressId = windowRef.crypto.randomUUID()
        const off = on('hoi4.debug.progress', event => { if (event.progressId === progressId) onProgress(event.phase) })
        return requestWithSignal('hoi4.debug.inspectSave', { ...options, progressId }, true).finally(off)
      },
    }),
    pickEntity: options => requestWithSignal('hoi4.pickEntity', options, true),
    knowledge: Object.freeze({ query: options => readOptional('hoi4.knowledge.query', options) }),
    countries: Object.freeze({ preview: options => read('host.previewCountries', options) }),
    catalog: Object.freeze({ query: options => readOptional('hoi4.catalog.query', options) }),
    script: Object.freeze({ explainFragment: options => readOptional('hoi4.script.explainFragment', options) }),
    localisation: Object.freeze({
      readDisplay: readLocalisationDisplay,
      planWrite: request => read('hoi4.localisation.planWrite', request),
      readDisplayBatch: options => read('hoi4.localisation.readDisplayBatch', options),
      stageBatch: options => userOperation('hoi4.localisation.stageBatch', options),
      onChanged: onLocalisationChanged,
      /** @param {{key: string, signal?: AbortSignal}} options @returns {Promise<{applied: boolean} | null>} */
      edit: options => requestWithSignal("host.editLocalisation", options, true),
    }),
    map: Object.freeze({
      context: options => read('hoi4.map.context', options),
      selectSnapshot: options => requestWithSignal('hoi4.map.selectSnapshot', options, true),
      query: options => read('hoi4.map.query', options),
      openMode: options => read('hoi4.map.openMode', options),
      focusState: options => read('hoi4.map.focusState', options),
      publishColors: options => read('hoi4.map.publishColors', options),
      onModeVisibilityChanged: listener => on('hoi4.map.modeVisibilityChanged', listener),
      onModeChanged: listener => on('hoi4.map.modeChanged', listener),
      onEdit: listener => on('hoi4.map.edit', listener),
      onModeClicked: listener => on('hoi4.map.modeClicked', listener),
      setOverlay: options => call('hoi4.map.setOverlay', options),
      clearOverlay: options => call('hoi4.map.clearOverlay', options),
      /** @param {{value?: number, initialTag?: string, multiple?: boolean, signal?: AbortSignal}} [options] @returns {Promise<{stateId: number, stateIds: number[], name?: string} | null>} */
      pickState: options => requestWithSignal("hoi4.map.pickState", options, true),
      /** @param {{value?: number, stateId?: number, multiple?: boolean, signal?: AbortSignal}} [options] @returns {Promise<{provinceId: number, provinceIds: number[], stateId?: number} | null>} */
      pickProvince: options => requestWithSignal("hoi4.map.pickProvince", options, true),
    }),
    gfx: Object.freeze({
      importSprite: options => userOperation('hoi4.gfx.importSprite', options),
      /** @param {{value?: string, signal?: AbortSignal}} options @returns {Promise<{name: string} | null>} */
      pickSprite: options => requestWithSignal("host.pickGfxSprite", options, true),
      /** @param {{names: string[], signal?: AbortSignal}} options @returns {Promise<{sprites: {name: string, dataUrl: string}[]} | null>} */
      previewSprites: options => readOptional("host.previewGfxSprites", options),
    }),
    gui: Object.freeze({
      /** @param {XiapackGameGuiPreviewTarget|null} target @returns {Promise<{registered: boolean}>} */
      setPreview: (target, options) => call("host.setGuiPreview", { target, ...options && { revision: options.revision } }),
      setPreviewOverlay: overlay.setPreviewOverlay,
      clearPreviewOverlay: overlay.clearPreviewOverlay,
      updatePreviewViewModel: options => call("hoi4.gui.updatePreviewViewModel", options),
      onInteraction: listener => on("hoi4.gui.interaction", listener),
      onContextChanged: listener => on("hoi4.gui.contextChanged", listener),
    }),
    decisions: Object.freeze({
      listCategory: (categoryId, cursor = 0) => call('hoi4.decisions.listCategory', { categoryId, cursor }),
      cancelCategory: () => call('hoi4.decisions.cancelCategory'),
      create: options => request('hoi4.decisions.create', options, true),
    }),
  })

  const scheduler = Object.freeze({
    checkpoint: (runId) => call("scheduler.checkpoint", { runId }),
    complete: (runId, result = null) => call("scheduler.complete", { runId, result }),
    fail: (runId, error) => call("scheduler.fail", { runId, error: String(error?.message ?? error ?? "") }),
    onTask(listener) {
      return on("scheduler.run", async (task) => {
        try {
          await call("scheduler.checkpoint", { runId: task.runId, ready: true })
          const result = await listener(task, {
            checkpoint: () => call("scheduler.checkpoint", { runId: task.runId }),
          })
          await call("scheduler.complete", { runId: task.runId, result })
        } catch (error) {
          await call("scheduler.fail", {
            runId: task.runId,
            error: String(error?.message ?? error ?? "XIAPACK_BACKGROUND_TASK_FAILED"),
          }).catch(() => {})
        }
      })
    },
  })

  const workspace = Object.freeze({
    async subscribeChanges(patterns, listener) {
      if (typeof listener !== "function") throw new Error("XIAPACK_WORKSPACE_CHANGE_LISTENER_INVALID")
      const subscription = await call("workspace.change.subscribe", { patterns })
      const off = on("workspace.change", (event) => {
        if (event.subscriptionId === subscription.subscriptionId) listener(event)
      })
      return async () => {
        off()
        return await call("workspace.change.unsubscribe", { subscriptionId: subscription.subscriptionId })
      }
    },
  })

  const projectLanguage = Object.freeze({
    current: () => call("host.getProjectLanguage"),
    onDidChange: (listener) => on("project.language.changed", listener),
  })

  const storage = Object.freeze({
    get: (key, options) => read("storage.get", { ...options, key }),
    getMany: (keys, options) => read("storage.getMany", { ...options, keys }),
    set: (key, value, { scope } = {}) => call("storage.set", { key, value, ...(scope && { scope }) }),
    setMany: (entries, { scope } = {}) => call("storage.setMany", { entries, ...(scope && { scope }) }),
    delete: (key, { scope } = {}) => call("storage.delete", { key, ...(scope && { scope }) }),
    list: options => read("storage.list", options),
  })

  const media = Object.freeze({
    takeHandoff: () => call('media.takeHandoff', {}),
    onHandoff: listener => on('media.handoff', listener),
    releaseBlob: blobHandle => call('media.releaseBlob', { blobHandle }),
    renewBlob: blobHandle => call('media.renewBlob', { blobHandle }),
    decodeImage: options => read("media.decodeImage", options),
    encodeImage: options => call("media.encodeImage", options),
    probeAudio: options => requestWithSignal('media.probeAudio', options),
    transcodeAudio: options => requestWithSignal('media.transcodeAudio', options),
    openImageViewer: (file, { source = "package" } = {}) => call("host.openImageViewer", { file, source }),
    editImage: options => userOperation('host.editImage', options),
  })

  function requestWithSignal(method, { signal, ...options } = {}, waitForUser = false) {
    if (signal?.aborted) return Promise.resolve(null)
    if (!signal) return request(method, options, waitForUser)
    const editId = windowRef.crypto.randomUUID()
    const cancel = () => { void call(method, { action: "cancel", editId }).catch(() => {}) }
    signal.addEventListener("abort", cancel, { once: true })
    return request(method, { ...options, editId }, waitForUser).finally(() => signal.removeEventListener("abort", cancel))
  }
  const editScript = options => requestWithSignal("host.editScript", options, true)
  const scriptEditor = createXiapackScriptEditorClient({ windowRef, call, on, editScript })
  const ui = Object.freeze({
    /** @param {XiapackScriptEditorOptions & {signal?: AbortSignal}} options @returns {Promise<{value: string} | null>} */
    editScript,
    /** @type {(container: HTMLElement, options: XiapackEmbeddedScriptEditorOptions) => Promise<XiapackEmbeddedScriptEditor>} */
    mountScriptEditor: scriptEditor.mount,
    showContextMenu(event, items) {
      event.preventDefault()
      return call("host.showContextMenu", { x: event.clientX, y: event.clientY, keyboard: event.button !== 2, items })
    },
    onContextMenuAction: listener => on("ui.contextMenuAction", ({ id }) => listener(id)),
  })

  function dispose() {
    if (disposed) return
    overlay.cancel()
    disposed = true
    if (requestedLocalisationWatch) {
      requestedLocalisationWatch = false
      void call('hoi4.localisation.unwatch').catch(() => {})
    }
    widgetLifetime?.abort()
    uiAutomation.dispose()
    scriptEditor.dispose()
    commandBridge.dispose()
    providerBridge.dispose()
    windowRef.removeEventListener("pagehide", dispose)
    windowRef.removeEventListener("message", onMessage)
    requests.dispose()
    listeners.clear()
  }

  const chat = Object.freeze({
    getContext: () => call('chat.getContext'),
    insertPrompt: (options) => call('chat.insertPrompt', options),
  })
  return {
    role,
    host: Object.freeze({
      capabilities: () => call('host.getCapabilities'),
      onCapabilitiesChanged: listener => on('capabilities.changed',listener),
      onRuntimeDiagnostic: listener => on('runtime.diagnostic',listener),
      pickColor: options => requestWithSignal('host.pickColor', options, true),
      /** @type {import('../types/index.js').XiapackHostClient['pickLocalFile']} */
      pickLocalFile: options => requestWithSignal('host.pickLocalFile', options, true),
      /** @type {import('../types/index.js').XiapackHostClient['exportFile']} */
      exportFile: options => requestWithSignal('host.exportFile', options, true),
    }),
    extensions: Object.freeze({...providerBridge.extensions,onDependencyChanged: listener => on('dependencies.changed',listener)}),
    auditor: Object.freeze({ reportProblems: params => call('auditor.reportProblems', params) }),
    ...(widgetLifetime && { widget: createWidgetClient({ call, windowRef, signal: widgetLifetime.signal }) }),
    call,
    editor,
    project,
    hoi4,
    persistence,
    draft,
    scheduler,
    workspace,
    projectLanguage,
    storage,
    ai: Object.freeze({generateImage: options => userOperation('ai.generateImage',options)}),
    media,
    chat,
    ui,
    on,
    commands: Object.freeze({ register: commandBridge.register }),
    onExporter(listener) {
      return on("exporter.invoke", ({ exporterId }) => listener(exporterId))
    },
    dispose,
  }
}
export { applyBlockSchemaEdits, findSourceNode, readSourceBlock } from './BlockSchema.js'

export function packMapColors(rows) {
  const colors = new Uint32Array(rows.length * 2)
  let tips
  rows.forEach(({ id, color, tooltip }, i) => {
    if (!Number.isInteger(id) || id <= 0 || id > 0xffffffff || !/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(color))
      throw Error('XIAPACK_MAP_MODE_PAYLOAD_INVALID')
    colors[2*i] = id
    colors[2*i+1] = Number.parseInt(color.slice(1) + (color.length === 7 ? '80' : ''), 16)
    if (tooltip !== undefined) (tips ??= Array(rows.length).fill(null))[i] = tooltip
  })
  return tips ? { colors, tips } : { colors }
}
