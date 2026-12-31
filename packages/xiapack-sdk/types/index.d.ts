export function localisationInlineParts(value: string): ({ text: string; code?: string } | { sprite: string; token: string })[]
import type { XiapackApiVersion } from './manifest.js'
import type { XiapackWidgetClient } from './widget.js'
import type { XiapackProjectClient, XiapackDraftFile, XiapackDraftResult, XiapackBlobRef, XiapackReadOptions } from './project.js'
import type * as Document from './document.js'
import type * as Hoi4 from './hoi4.js'

export type * from './manifest.js'
export type * from './widget.js'
export type * from './project.js'
export type * from './hoi4.js'
export type * from './snapshots.js'
import type * as Snapshots from './snapshots.js'
export type * from './document.js'
export { createDocumentViewHistory, documentAffectedObjectBindings } from './document.js'
export * from './performance.js'

export type XiapackJsonValue = null | boolean | number | string | XiapackJsonValue[] | { [key: string]: XiapackJsonValue }
export type XiapackOptionalPromise<T> = T | Promise<T>
export type XiapackUnsubscribe = () => void
export interface XiapackRange { from: number; to: number }
export interface XiapackTextEdit extends XiapackRange { insert: string }
/** Host-injected frame roles. An editor mounted on an object uses builtin. */
export type XiapackFrameRole = 'view' | 'widget' | 'command' | 'provider' | 'background' | 'builtin'
export type XiapackFrameIdentity<Role extends XiapackFrameRole> = {
  instanceId: string
  generation: number
} & (Role extends 'provider' ? { role: Role; providerId: string; schemaVersion: string }
  : Role extends 'widget' ? { role: Role; toolId?: string }
  : Role extends 'view' ? { role?: Role } : { role: Role })

export interface XiapackRpcClientOptions<Role extends XiapackFrameRole = 'view'> {
  identity?: XiapackFrameIdentity<Role>
  target?: Pick<Window, 'postMessage'>
  windowRef?: Window
  timeoutMs?: number
  idPrefix?: string
}

export const XIAPACK_HOI4_DIALECT_VALIDATION_MODES: Readonly<{ hostAst: 'host-ast'; structural: 'structural' }>
export const XIAPACK_BINARY_LIMITS: Readonly<{ chunkBytes: 1048576; draftBytes: 16777216; readableFileBytes: 67108864 }>
export const XIAPACK_HOI4_SOURCE_RPC_LIMITS: Readonly<{
  'hoi4.source.inspect': Readonly<{ requestsPerMinute: 60; burst: 10; timeoutMs: 3000; responseBytes: 262144 }>
  'hoi4.source.diagnostics': Readonly<{ requestsPerMinute: 10; burst: 2; timeoutMs: 10000; responseBytes: 524288; maximumItems: 200 }>
  'hoi4.catalog.query': Readonly<{ requestsPerMinute: 30; burst: 5; timeoutMs: 5000; responseBytes: 524288; maximumItems: 100 }>
}>

export type XiapackStableFeature =
  | 'host.getCapabilities'
  | 'host.bindDocumentKeys'
  | 'host.listWorkspaceEditors'
  | 'hoi4.catalog.query'
  | 'hoi4.environment.info'
  | 'hoi4.history.project'
  | 'hoi4.history.projectBatch'
  | 'hoi4.references.query'
  | 'hoi4.objects.create'
  | 'hoi4.gfx.importSprite'
  | 'hoi4.localisation.readDisplayBatch'
  | 'hoi4.localisation.planWrite'
  | 'hoi4.localisation.stageBatch'
  | 'project.createOverride'
  | 'project.createOverrides'
  | 'draft.stageBatch'
  | 'hoi4.knowledge.query'
  | 'hoi4.script.explainFragment'
  | 'hoi4.decisions.listCategory'
  | 'hoi4.decisions.cancelCategory'
  | 'hoi4.decisions.create'
  | 'host.previewCountries'
  | 'hoi4.pickEntity'
  | 'host.pickColor'
  | 'hoi4.map.setOverlay'
  | 'hoi4.map.clearOverlay'
  | 'hoi4.map.context'
  | 'hoi4.map.selectSnapshot'
  | 'hoi4.map.query'
  | 'hoi4.map.publishColors'
  | 'hoi4.gui.setPreviewOverlay'
  | 'hoi4.gui.clearPreviewOverlay'
  | 'hoi4.map.openMode'
  | 'hoi4.map.focusState'
  | 'host.pickLocalFile'
  | 'host.editImage'
  | 'ai.generateImage'
  | 'media.takeHandoff'
  | 'host.exportFile'
  | 'auditor.reportProblems'
  | 'hoi4.debug.readLogs'
  | 'hoi4.debug.inspectSave'
  | 'hoi4.runtime.step'
  | 'extensions.queryProvider'
  | 'media.probeAudio'
  | 'media.transcodeAudio'
  | 'chat.getContext'
  | 'chat.insertPrompt'

export interface XiapackHostCapabilities {
  apiVersion: Extract<'2.0', XiapackApiVersion>
  games: 'hoi4'[]
  features: XiapackStableFeature[]
  limits: {
    inlineTools: number
    dependencies: number
    providers: number
    auditors: number
    guiLayers: number
    guiControls: number
    guiRows: number
    guiBytes: number
    audioBytes: number
    audioSeconds: number
    inlayHints: number
  }
}
export type XiapackColorFormat = 'hex' | 'rgb' | 'hsv'
export interface XiapackColorOptions { format: XiapackColorFormat; initial?: string | [number, number, number]; signal?: AbortSignal }
export interface XiapackColorSelection { value: string; components: [number, number, number] }

export type XiapackLocalFileFormat = 'csv' | 'tsv' | 'json' | 'txt' | 'png' | 'jpg' | 'jpeg' | 'webp' | 'dds' | 'tga' | 'ogg' | 'wav' | 'bmp' | 'gif' | 'apng' | 'mp4' | 'webm' | 'mp3' | 'flac' | 'm4a'
export interface XiapackLocalFileFilter { name: string; extensions: XiapackLocalFileFormat[] }
export interface XiapackLocalFileBaseOptions { filters: XiapackLocalFileFilter[]; signal?: AbortSignal }
export type XiapackLocalFile = { name: string; mime: string; bytes: number } &
  ({ textPreview: string; blobHandle?: never } | { blobHandle: string; textPreview?: never })
export type XiapackLocalExport = { signal?: AbortSignal; suggestedName: string; format: XiapackLocalFileFormat } &
  ({ content: string; blobHandle?: never } | { blobHandle: string; content?: never })
export type StorageOptions = { scope?: "project" | "global" }
export interface XiapackHostClient {
  capabilities(): Promise<XiapackHostCapabilities>
  onCapabilitiesChanged(listener:(event:{active:boolean})=>void):XiapackUnsubscribe
  onRuntimeDiagnostic(listener:(event:{extensionId:string;version:string;file:string;method:string;documentVersion:number|null;code:string|null})=>void):XiapackUnsubscribe
  pickColor(options: XiapackColorOptions): Promise<XiapackColorSelection | null>
  pickLocalFile(options: XiapackLocalFileBaseOptions & { multiple: true }): Promise<XiapackLocalFile[] | null>
  pickLocalFile(options: XiapackLocalFileBaseOptions & { multiple?: false }): Promise<XiapackLocalFile | null>
  pickLocalFile(options: XiapackLocalFileBaseOptions & { multiple?: boolean }): Promise<XiapackLocalFile | XiapackLocalFile[] | null>
  exportFile(options: XiapackLocalExport): Promise<{ name: string; bytes: number } | null>
}
export interface XiapackAuditProblem {
  severity: 'error' | 'warning' | 'info'
  file: string
  line: number
  message: string
  code: string
  column?:number; endLine?:number; endColumn?:number
  fixFiles?: {file:string; edits:XiapackTextEdit[]; expectedFingerprint?:string}[]
  fixEdits?: XiapackTextEdit[]
  expectedFingerprint?: string
}
export interface XiapackAuditReport { auditorId: string; runToken?: string; file?:string; documentId?:number; revision?:number; problems: XiapackAuditProblem[] }

export interface XiapackProviderRequest<Input extends XiapackJsonValue = XiapackJsonValue> { extensionId: string; providerId: string; params: Input; signal?: AbortSignal; timeoutMs?: number }
export interface XiapackProviderContext { providerId: string; schemaVersion: string; signal: AbortSignal }
export interface XiapackProviderClient extends XiapackConsumerClient {
  registerProvider<Input extends XiapackJsonValue = XiapackJsonValue, Output extends XiapackJsonValue = XiapackJsonValue>(
    providerId: string,
    handler: (params: Input, context: XiapackProviderContext) => XiapackOptionalPromise<Output | void>,
  ): XiapackUnsubscribe
}
export interface XiapackConsumerClient {
  onDependencyChanged(listener:(event:{extensionId:string;active:boolean;version:string|null})=>void):XiapackUnsubscribe
  queryProvider<Output extends XiapackJsonValue = XiapackJsonValue>(request: XiapackProviderRequest): Promise<Output>
}

export type XiapackMediaSource = { kind: 'project' | 'effective'; file: string } | { kind: 'blob'; blobHandle: string }
export type XiapackImageFormat = 'dds' | 'tga' | 'png' | 'bmp'
export type XiapackImageInput =
  | { kind: 'blob'; blobHandle: string }
  | { kind: 'pngBase64'; data: string }
  | { kind: 'indexed8'; blobHandle: string; width: number; height: number }
export interface XiapackImageEncode {
  input: XiapackImageInput
  format: XiapackImageFormat
  mipmaps?: boolean
  ddsPixelFormat?: 'bgra8' | 'a8r8g8b8' | 'bc1' | 'bc3' | 'r5g6b5' | 'a1r5g5b5'
  bmpColorMode?: 'rgb24' | 'gray8' | 'indexed8'
  palette?: string[]
}
export interface XiapackDecodedImage {
  width: number
  height: number
  format: XiapackImageFormat
  mipCount: number
  blobHandle: string
  indexedPalette?: string[]
  indicesBlobHandle?: string
}
export interface XiapackAudioProbe { durationSeconds: number; codec: string; container: string; sampleRate: number; channels: number }
export interface XiapackAudioSource { source: XiapackMediaSource; signal?: AbortSignal }
export interface XiapackAudioTranscode extends XiapackAudioSource { format: 'ogg' | 'wav'; sampleRate: number; channels: number }
export interface XiapackImageFile { file: string; source?: 'project' | 'package' }
export interface XiapackDialogImage { name: string; dataUrl: string; width: number; height: number }
export interface XiapackImageEditOptions {
  target?: 'image' | 'leader' | 'advisor' | 'radio' | 'flag'
  width?: number
  height?: number
  styleId?: string
  selectionId?: string
  signal?: AbortSignal
  file?: string
  source?: 'project' | 'package'
  layers?: Record<string, XiapackImageFile | { selectionId: string }>
}
export type XiapackImageTemplateResult = {
  name: string
  outputs: (XiapackBlobRef & { id: string; width: number; height: number; noOfFrames: number;
    dataUrl?: string; frames?: number; animation?: { fps: number; looping: boolean }
    format: 'dds' | 'tga'; ddsPixelFormat?: 'bgra8' | 'a8r8g8b8' | 'bc1' | 'bc3' | 'r5g6b5' | 'a1r5g5b5' })[]
}
export interface XiapackImageTemplateEditOptions {
  templateId: string
  selectedFile?: { name: string; blobHandle: string }
  selectedFiles?: { name: string; blobHandle: string }[]
  signal?: AbortSignal
}
export type XiapackReceivedImage = XiapackBlobRef & { width:number; height:number; mime:string; name:string; order:number }
export interface XiapackMediaClient {
  takeHandoff(): Promise<XiapackReceivedImage[]>
  onHandoff(listener: () => void): XiapackUnsubscribe
  releaseBlob(blobHandle: string): Promise<boolean>
  renewBlob(blobHandle: string): Promise<boolean>
  decodeImage(options: { source: XiapackMediaSource; mip?: number; signal?: AbortSignal }): Promise<XiapackDecodedImage>
  encodeImage(options: XiapackImageEncode): Promise<XiapackBlobRef>
  probeAudio(options: XiapackAudioSource): Promise<XiapackAudioProbe | null>
  transcodeAudio(options: XiapackAudioTranscode): Promise<XiapackBlobRef | null>
  openImageViewer(file: string, options?: { source?: 'project' | 'package' }): Promise<{ opened: true }>
  editImage(options:{mode:"select";signal?:AbortSignal}): Promise<(XiapackDialogImage & { selectionId: string }) | null>
  editImage(options: XiapackImageEditOptions & {mode:"crop";signal?:AbortSignal}): Promise<XiapackDialogImage | null>
  editImage(options: XiapackImageTemplateEditOptions & {mode:"template";signal?:AbortSignal}): Promise<XiapackImageTemplateResult | null>
}

export type XiapackLogFile = 'error.log' | 'game.log' | 'setup.log' | 'system.log' | 'exceptions.log' | 'debug.log'
export const XIAPACK_DEBUG_LOGS: readonly XiapackLogFile[]
export interface XiapackLogCursor { file: XiapackLogFile; endOffset: number; expectedFile: XiapackJsonValue }
export type XiapackLogPage = { schema: 'xia.hoi4.debug.logs.v2'; file: XiapackLogFile } & (
  | { status: 'ready'; content: string; startOffset: number; endOffset: number; sizeBytes: number; encoding: string; nextCursor: XiapackLogCursor | null }
  | { status: 'unavailable' | 'selection_required'; nextCursor: null }
)
export interface XiapackLogOptions { file: XiapackLogFile; cursor?: XiapackLogCursor; maxBytes?: number; signal?: AbortSignal }
export interface XiapackSaveOptions { timeoutMs?: number; onProgress?: (phase: "selecting" | "queued" | "parsing" | "paging" | "complete" | "failed") => void; saveHandle?: string; tag?: string; variablePrefix?: string; cursor?: number; limit?: number; signal?: AbortSignal }
export interface XiapackSavePage {
  schema: 'xia.hoi4.debug.save.v2'
  saveHandle: string
  player: string
  date: string
  country: {
    tag: string
    stability: number | null
    warSupport: number | null
    politicalPower: number | null
    manpower: number | null
    commandPower: number | null
    fuel: number | null
    fuelRatio: number | null
    convoys: number | null
    researchSlots: number | null
    armyExperience: number | null
    navyExperience: number | null
    airExperience: number | null
    variables: Record<string, XiapackJsonValue>
    arrays: Record<string, XiapackJsonValue[]>
  } | null
  nextCursor: number | null
}
export interface XiapackHoi4Client {
  environment: { info(options?: { signal?: AbortSignal }): Promise<Hoi4.XiapackEnvironmentInfo> }
  history: { project(options: Hoi4.XiapackHistoryQuery): Promise<Hoi4.XiapackHistoryProjection | null>
    projectBatch(options: {date: string; targets: ({tag:string}|{stateId:number})[]; offset?:number; limit?:number; includeOperations?:boolean; signal?:AbortSignal}): Promise<{items:(Omit<Hoi4.XiapackHistoryProjection,"operations"> & {operations:Hoi4.XiapackHistoryProjection["operations"]|null}|null)[]; environmentSnapshotId:string; nextOffset:number|null}> }
  references: { query(options: Hoi4.XiapackReferenceQuery): Promise<Hoi4.XiapackReferencePage> }
  objects: { create(options: XiapackObjectCreateOptions): Promise<{ created: false } | { created: true; id: string; file: string }> }
  debug: {
    readLogs(options: XiapackLogOptions): Promise<XiapackLogPage | null>
    inspectSave(options: Snapshots.XiapackWorldQuery): Promise<Snapshots.XiapackWorldPage | null>
    inspectSave(options?: XiapackSaveOptions): Promise<XiapackSavePage | null>
  }
  pickEntity(options: Hoi4.XiapackEntityPickerOptions): Promise<Hoi4.XiapackEntitySelection | null>
  countries: { preview(options: { tags: string[]; signal?: AbortSignal }): Promise<{ items: { id: string; title: string; dataUrl?: string }[] } | null> }
  catalog: { query(options: Hoi4.XiapackCatalogQuery): Promise<Hoi4.XiapackPage<Hoi4.XiapackCatalogItem, Hoi4.XiapackCatalogKind> | null> }
  knowledge: { query(options: Hoi4.XiapackKnowledgeQuery): Promise<Hoi4.XiapackPage<Hoi4.XiapackKnowledgeItem, Hoi4.XiapackKnowledgeKind> | null> }
  script: { explainFragment(options: Hoi4.XiapackExplainFragmentOptions): Promise<Hoi4.XiapackFragmentExplanation | null> }
  localisation: {
    readDisplay(query: Hoi4.XiapackDisplayRead): Promise<Hoi4.XiapackLocalisationResult>
    planWrite(request: Hoi4.XiapackAuthoringWritePlan): Promise<{ targets: Hoi4.XiapackLocalisationTarget[] }>
    readDisplayBatch(options: Hoi4.XiapackDisplayBatch): Promise<Hoi4.XiapackLocalisationResult[]>
    stageBatch(options: { entries: { file: string; locale: string; key: string; value: string }[]; signal?: AbortSignal }): Promise<{ staged: boolean; files: string[] }>
    onChanged(listener: (event: Hoi4.XiapackLocalisationChange) => void): XiapackUnsubscribe
    edit(options: { key: string; signal?: AbortSignal }): Promise<{ applied: boolean } | null>
  }
  runtime: { step(options: Snapshots.XiapackStepRequest): Promise<Snapshots.XiapackStepResult | null> }
  map: Hoi4.XiapackMapClient
  gfx: {
    importSprite(options: { name: string; gfxFile: string; assetDirectory: string; signal?: AbortSignal }): Promise<
      { staged: false } | { staged: true; name: string; gfxFile: string; textureFile: string }>
    pickSprite(options?: { value?: string; signal?: AbortSignal }): Promise<{ name: string } | null>
    previewSprites(options: { names: string[]; frame?: number; signal?: AbortSignal }): Promise<{ sprites: { name: string; dataUrl: string; noOfFrames: number; frame: number }[] } | null>
  }
  gui: Hoi4.XiapackGuiClient
  decisions: {
    listCategory(categoryId: string, cursor?: number): Promise<XiapackJsonValue>
    cancelCategory(): Promise<XiapackJsonValue>
    create(options: XiapackDecisionCreateOptions): Promise<{ created: false } | { created: true; categoryId: string }>
  }
}
export interface XiapackDecisionCreateOptions {
  categoryDefaults?: { id: string; file: string; registrationFile: string; title?: string; desc?: string; icon?: string; picture?: string;
    priority?: string; scriptedGui?: string; onMapMode?: string; visibleWhenEmpty?: string; visibilityType?: string;
    visible?: string; allowed?: string; available?: string; onMapArea?: string; customIcon?: string; highlightStates?: string;
    customCostTrigger?: string; aiWillDo?: string }
  decisionDefaults?: { categoryId?: string; file?: string; id?: string; title?: string; desc?: string; icon?: string;
    cost?: string; daysRemove?: string; daysReEnable?: string; visible?: string; available?: string; completeEffect?: string;
    removeEffect?: string; aiWillDo?: string; fireOnlyOnce?: 'yes' | 'no' | '' }
  companionEdits?: { documentId: number; baseVersion: number; edits: { from: number; to: number; insert: string }[] }
}
export interface XiapackObjectCreateOptions {
  kind: 'event' | 'idea' | 'dynamic_modifier' | 'character' | 'scripted_effect' | 'scripted_trigger'
  file: string
  defaults?: { id?: string; title?: string; description?: string; body?: string; categoryId?: string; role?: string; eventType?: string; icon?: string }
  companionEdits?: XiapackDecisionCreateOptions['companionEdits']
  signal?: AbortSignal
}
export interface XiapackScriptEditorOptions {
  value: string
  kind?: 'syntax' | 'effect' | 'trigger' | 'modifier' | 'ai_weight' | 'scripted_localisation'
  field?: string
  label?: string
  objectKind?: string
  objectId?: string
  startLine?: number
  selection?: { anchor: number; head: number }
  fieldAi?: boolean
}
export interface XiapackEmbeddedScriptEditorOptions extends Omit<XiapackScriptEditorOptions, 'selection'> {
  expand?: boolean
  readOnly?: boolean
  signal?: AbortSignal
  onChange?(value: string, details?: { source: 'input' | 'dialog' }): void
  onBlur?(value: string): void
  onError?(error: Error, details?: { action: string }): void
}
export interface XiapackEmbeddedScriptEditor {
  getValue(): string
  setValue(value: string): void
  setReadOnly(value: boolean): void
  setInvalid(value: boolean): void
  focus(): void
  isComposing(): boolean
  dispose(): void
}
export interface XiapackEditorClient {
  context(): Promise<Document.XiapackEditorContext>
  previewContext<T = XiapackJsonValue>(): Promise<T>
  onLaunch(listener: (origin: { file: string }) => void): XiapackUnsubscribe
  openDocument(file: string): Promise<XiapackJsonValue>
  workspaceEditors(): Promise<Array<{editorId: string; domain: string; active: boolean}>>
  openWorkspace(handle: string): Promise<{accepted: true}>
  navigate(target: { handle: string; line?: number; column?: number } | { editorId: string }): Promise<XiapackJsonValue>
  updateDocument(draft: Document.XiapackDocumentUpdate): Promise<Document.XiapackDocumentChange>
  bindDocumentKeys(declaration: Document.XiapackDocumentKeyDeclaration): Promise<Document.XiapackDocumentScope>
  setSelection(selection: XiapackJsonValue): Promise<XiapackJsonValue>
  requestSave(): Promise<XiapackJsonValue>
  onChanged(listener: (event: Document.XiapackDocumentChange) => void, filters?: { objectKeys?: string[]; localisationKeys?: string[] }): XiapackUnsubscribe
  onInputBoundary(listener: (event: Document.XiapackDocumentInputBoundary) => void): XiapackUnsubscribe
  completeInputBoundary(result: Document.XiapackDocumentInputResult): Promise<XiapackJsonValue>
  onSaveReceipt(listener: (receipt: XiapackJsonValue) => void): XiapackUnsubscribe
  bindDocument<Location = unknown>(options: Document.XiapackDocumentBindOptions<Location>): Document.XiapackDocumentBinding
}
export interface XiapackChatMessageSummary {
  id: string
  role: 'user' | 'assistant'
  text: string
}
export interface XiapackChatContext {
  mode: 'casual'
  assistantName: string
  scope: { modName: string; hasCustomSave: boolean }
  activeMessage?: XiapackChatMessageSummary | null
  messages: XiapackChatMessageSummary[]
}
export interface XiapackChatClient {
  getContext(): Promise<XiapackChatContext>
  insertPrompt(options: { text: string }): Promise<{ inserted: boolean }>
}
export interface XiapackCommandContext { runToken?: string; file?: string; [field: string]: XiapackJsonValue | undefined }
export interface XiapackTask { runId: string; taskId: string; runToken?: string; [field: string]: XiapackJsonValue | undefined }
export type XiapackCommandHandler = (context: XiapackCommandContext, options: { signal: AbortSignal }) => XiapackOptionalPromise<XiapackJsonValue | void>
export interface XiapackWorkspaceChange {
  subscriptionId: string
  revision: number
  origin: string
  changedPaths: string[]
  deletedPaths: string[]
  overflow: boolean
}
export type XiapackContextMenuItem = { id: string; disabled?: boolean } &
  ({ commandId: string; label?: string } | { commandId?: never; label: string })

interface XiapackRpcCommon<Role extends XiapackFrameRole> {
  readonly role: Role
  call<Result = unknown>(method: string, params?: object, options?: XiapackReadOptions): Promise<Result>
  on<Payload = unknown>(method: string, listener: (params: Payload) => void): XiapackUnsubscribe
  host: XiapackHostClient
  editor: XiapackEditorClient
  project: XiapackProjectClient
  hoi4: XiapackHoi4Client
  auditor: { reportProblems(params: XiapackAuditReport): Promise<{ accepted: number; truncated: boolean }> }
  persistence: {
    updateDraft: XiapackEditorClient['updateDocument']
    requestSave: XiapackEditorClient['requestSave']
    onReceipt: XiapackEditorClient['onSaveReceipt']
  }
  draft: {
    proposeBatch(options: { files: XiapackDraftFile[] }): Promise<XiapackDraftResult>
    stageBatch(options: { files: XiapackDraftFile[]; signal?: AbortSignal }): Promise<{ staged: boolean; files: string[] }>
  }
  scheduler: {
    checkpoint(runId: string): Promise<{ cancelled: boolean }>
    complete(runId: string, result?: XiapackJsonValue): Promise<{ accepted: boolean }>
    fail(runId: string, error: unknown): Promise<{ accepted: boolean }>
    onTask(listener: (task: XiapackTask, helpers: { checkpoint(): Promise<{ cancelled: boolean }> }) => XiapackOptionalPromise<XiapackJsonValue | void>): XiapackUnsubscribe
  }
  workspace: { subscribeChanges(patterns: string[], listener: (event: XiapackWorkspaceChange) => void): Promise<() => Promise<{ removed: boolean }>> }
  projectLanguage: {
    current(): Promise<Document.XiapackProjectLanguage>
    onDidChange(listener: (event: Document.XiapackProjectLanguage) => void): XiapackUnsubscribe
  }
  storage: {
    get<Value extends XiapackJsonValue = XiapackJsonValue>(key: string, options?: StorageOptions & {signal?: AbortSignal}): Promise<Value | null>
    getMany(keys: string[], options?: StorageOptions & {signal?: AbortSignal}): Promise<Record<string, XiapackJsonValue | null>>
    set(key: string, value: XiapackJsonValue, options?: StorageOptions): Promise<null>
    setMany(entries: Record<string, XiapackJsonValue>, options?: StorageOptions): Promise<null>
    delete(key: string, options?: StorageOptions): Promise<boolean>
    list(options?: StorageOptions & {signal?: AbortSignal}): Promise<string[]>
  }
  ai: {
    generateImage(options: {prompt:string; n?:number; aspect?:string; resolution?:string; transparent?:boolean; signal?:AbortSignal}):
      Promise<{status:'approved'; images:XiapackReceivedImage[]} | {status:'notConfigured'|'cancelled'} | null>
  }
  media: XiapackMediaClient
  chat: XiapackChatClient
  ui: {
    editScript(options: XiapackScriptEditorOptions & { signal?: AbortSignal }): Promise<{ value: string } | null>
    mountScriptEditor(container: HTMLElement, options: XiapackEmbeddedScriptEditorOptions): Promise<XiapackEmbeddedScriptEditor>
    showContextMenu(event: Pick<MouseEvent, 'preventDefault' | 'clientX' | 'clientY' | 'button'>, items: XiapackContextMenuItem[]): Promise<{ opened: boolean }>
    onContextMenuAction(listener: (id: string) => void): XiapackUnsubscribe
  }
  commands: { register(commandId: string, handler: XiapackCommandHandler): XiapackUnsubscribe }
  onExporter(listener: (exporterId: string) => void): XiapackUnsubscribe
  dispose(): void
}
export type XiapackRpcClient<Role extends XiapackFrameRole = XiapackFrameRole> =
  Role extends XiapackFrameRole ? XiapackRpcCommon<Role>
  & (Role extends 'provider' ? { extensions: XiapackProviderClient } : { extensions: XiapackConsumerClient })
  & (Role extends 'widget' ? { widget: XiapackWidgetClient } : { widget?: never }) : never

/** With host-injected identity, select a role explicitly or narrow by the returned role. */
export function createXiapackRpcClient<Role extends XiapackFrameRole = XiapackFrameRole>(options?: XiapackRpcClientOptions<Role>): XiapackRpcClient<Role>
export function findSourceNode(nodes: import('./project.js').XiapackSourceNode[] | undefined, path: import('./project.js').XiapackBlockEdit['path']): import('./project.js').XiapackSourceNode | null
export function applyBlockSchemaEdits(source: string, edits: XiapackTextEdit[]): string
export function readSourceBlock(source: string, node: import('./project.js').XiapackSourceNode | null): string

export function packMapColors(rows: Hoi4.XiapackMapTint[]): Hoi4.XiapackPackedColors
