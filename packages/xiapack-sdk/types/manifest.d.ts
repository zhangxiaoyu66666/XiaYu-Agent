import type { XiapackEditorSectionSlot } from './editorSectionSlots.js'
export type { XiapackEditorSectionSlot } from './editorSectionSlots.js'
import type { XiapackInlineToolContribution } from './inline-tools.js'
export type * from './inline-tools.js'

/** The version declared by a XIAPACK manifest, independent of npm SemVer. */
export type XiapackApiVersion = `2.${bigint}`

export type XiapackPermission =
  | 'project.read'
  | 'project.watch'
  | 'project.draft.propose'
  | 'project.binary.read'
  | 'project.binary.draft.propose'
  | 'project.persistence.propose'
  | 'project.writeBuiltinEditorFields'
  | 'project.write-policy.propose'
  | 'hoi4.clausewitz.ast.query'
  | 'hoi4.localisation.read'
  | 'hoi4.localisation.propose'
  | 'hoi4.script.completion'
  | 'hoi4.source.inspect'
  | 'hoi4.source.diagnostics'
  | 'hoi4.catalog.query'
  | 'hoi4.environment.read'
  | 'hoi4.dialect.override'
  | 'hoi4.map.overlay'
  | 'hoi4.knowledge.read'
  | 'hoi4.debug.logs.read'
  | 'hoi4.debug.save.read'
  | 'chat.read'
  | 'chat.prompt'
  | 'extensions.query'
  | 'ai.image.generate'
  | 'storage.kv'
  | 'media.image'
  | 'media.audio'
  | 'host.localFile.import'
  | 'host.localFile.export'
  | 'workspace.audit.report'

export interface XiapackManifestPermission {
  capability: XiapackPermission
  patterns?: string[]
  profiles?: XiapackWriteProfile[]
}

export type XiapackWriteProfile = 'hoi4.effective-text.v1' | 'hoi4.effective-binary.v1' | 'hoi4.structured-file.v1' | 'hoi4.localisation-entries.v1' | 'project.new-file.v1'
export interface XiapackLabels { 'en-US': string; 'zh-CN': string }

export interface XiapackDependency {
  id: string
  versions: string
  optional?: boolean
}

/** A read-only chapter of the software guide. No activation or permissions required. */
export interface XiapackTutorialContribution {
  id: string
  labels: XiapackLabels
  markdown: XiapackLabels
}

export interface XiapackProviderContribution {
  id: string
  schemaVersion: string
  labels: XiapackLabels
}

export interface XiapackAuditorContribution {
  id: string
  labels: XiapackLabels
  filePatterns?: string[]
}

export interface XiapackLocalisationConflictContribution {
  id: string
  labels: XiapackLabels
  filePatterns: string[]
  keyPattern: string
  conflictsWith: string
  when: 'coexist' | 'sameText' | 'differentText'
  severity: 'warning' | 'error'
}


export interface XiapackContribution {
  id: string
  title?: string
  titleKey?: string
  filePatterns?: string[]
  fileKinds?: string[]
  [field: string]: unknown
}

export type XiapackCommandPlacement = 'toolsMenu' | 'projectTreeContext' | 'chatToolbar' | 'chatMessageAction'
export type XiapackRibbonBuiltinGroup = 'home' | 'text' | 'code' | 'editor'
export type XiapackRibbonGroup = XiapackRibbonBuiltinGroup | { id: string; labels: XiapackLabels }
export type XiapackCommandContribution = XiapackContribution
  & ({ title: string } | { titleKey: string })
  & ({ placements?: never; ui?: never; ribbonGroup?: never; labels?: XiapackLabels }
    | { placements?: never; ui?: never; ribbonGroup: XiapackRibbonGroup; labels: XiapackLabels }
    | { placements: XiapackCommandPlacement[]; ribbonGroup?: never; labels: XiapackLabels;
        ui?: { presentation: 'modal'; width?: number; height?: number } })

/** editor.previewContext<XiapackOpeningContext>() on an opening section or scene. */
export interface XiapackOpeningContext {
  scope: 'country' | 'bookmark'
  stage?: string
  tag: string
  date: string | { year: number; month: number; day: number; hour?: number }
  dlc: string[]
  sourceLayer: string
  bookmark?: { id: string; occurrence?: number }
  countryKey?: string
  pageId?: string
  previewId?: string
  selection?: XiapackOpeningSelection
}
export interface XiapackOpeningSelection {
  kind?: string; id?: string; field?: string; control?: string; window?: string
  instanceId?: string; sourceText?: string
  dynamicRow?: { key?: string; listName?: string; index: number; value?: number }
}
export type XiapackOpeningRoute = {
  file?: string; window?: string; script?: string; id?: string; control?: string; mechanism?: string
  trigger?: 'click' | 'doubleClick' | 'contextMenu'
} & ({ action?: never; target?: never }
  | { action: 'editor' | 'section' | 'scene'; target: string }
  | {
      action: 'builtin'
      target: 'country-history' | 'idea' | 'decision' | 'focus' | 'technology' | 'character'
        | 'localisation' | 'map' | 'gui-source' | 'politics'
      objectId?: string
      field?: string
    })
export interface XiapackOpeningCanvas {
  file: string; window: string; visible?: boolean; controls?: Record<string, boolean>
  runtime?: { scriptedGui: { file: string; id: string }; state: { flags?: Record<string, boolean>; variables?: Record<string, number | string> } }
}
export interface XiapackOpeningScene {
  scope: 'country' | 'bookmark'
  presentation?: 'popup' | 'page'
  autoOpen?: boolean
  driver?: boolean
  labels?: XiapackLabels
  gui?: import('./hoi4.js').XiapackGameGuiPreviewTarget & {
    label?: never; objectKey?: never; context?: never; decisionCategory?: never
  }
}

export type XiapackImplementationContribution = XiapackContribution & { implementation: string }
  & ({ kind: 'editor-section'; target: XiapackEditorSectionSlot; mode?: 'augment' | 'replace'; canvas?: XiapackOpeningCanvas[]; routes?: XiapackOpeningRoute[] }
    | { kind: 'scene'; target: string; opening?: XiapackOpeningScene; canvas?: XiapackOpeningCanvas[]; routes?: XiapackOpeningRoute[] }
    | { kind: 'editor' | 'rule' | 'parser' | 'script'; target: string })

export type XiapackBuiltinObjectKind =
  | 'bookmark'
  | 'focus'
  | 'state'
  | 'province'
  | 'country-history'
  | 'event'
  | 'decision'
  | 'idea'
  | 'character'
  | 'technology'
  | 'unit'
  | 'gui'
  | 'trait'
  | 'ideology'
  | 'dynamic-modifier'
  | 'mio'
  | 'unit-naming'
  | 'gfx'
type XiapackFlagKeys = { setKey: string; clearKey: string; blockValueKey?: string; inspectNested?: boolean }
export type XiapackEditorFieldCellType = 'string' | 'number' | 'bool'
type XiapackEditorFieldEntityKind = 'country_tag' | 'state' | 'province' | 'focus' | 'event' | 'idea' | 'character' | 'technology'
type XiapackEditorFieldColorFormat = 'rgb' | 'hsv' | 'hex'
type XiapackEditorFieldScriptKind = 'syntax' | 'effect' | 'trigger' | 'modifier'
export type XiapackEditorFieldColumn = { key: string; label?: string } & (
  | { type: XiapackEditorFieldCellType | 'sprite' | 'localisation' }
  | { type: 'enum'; options: string[] }
  | { type: 'entity'; entityKind: XiapackEditorFieldEntityKind }
  | { type: 'color'; format: XiapackEditorFieldColorFormat }
  | { type: 'script'; scriptKind: XiapackEditorFieldScriptKind }
  | { type: 'image'; size: [number, number]; file?: string; templateId?: string }
)
export type XiapackEditorFieldWidget =
  | { kind: 'sprite' | 'localisation' }
  | { kind: 'script'; scriptKind: XiapackEditorFieldScriptKind }
  | { kind: 'entity'; entityKind: XiapackEditorFieldEntityKind }
  | { kind: 'color'; format: XiapackEditorFieldColorFormat }
  | { kind: 'image'; file: string; size: [number, number]; templateId?: string }
  | { kind: 'structured-list'; itemType?: XiapackEditorFieldCellType;
      columns?: XiapackEditorFieldColumn[] }
export type XiapackEditorFieldValue = string | number | boolean
export type XiapackEditorFieldRowEdit =
  | { action: 'add' }
  | { action: 'remove'; index: number }
  | { action: 'set'; index: number; column?: string; value: XiapackEditorFieldValue }
export type XiapackWasmFieldDescriptor = {
  id: string
  label: string
  indices?: number[]
  readOnlyReason?: string
  validation?: string | { valid?: boolean; message?: string }
} & (
  | { kind: 'bool'; value: boolean }
  | { kind: 'number' | 'slider'; value: number; min?: number; max?: number; step?: number }
  | { kind: 'string'; value: string }
  | { kind: 'enum'; value: string; options: string[] }
  | { kind: 'list'; value: XiapackEditorFieldValue[] }
  | { kind: 'structured-list'; widget: Extract<XiapackEditorFieldWidget, { kind: 'structured-list' }>;
      value: (XiapackEditorFieldValue | Record<string, XiapackEditorFieldValue>)[] }
  | { kind: Exclude<XiapackEditorFieldWidget['kind'], 'structured-list'>;
      widget: Exclude<XiapackEditorFieldWidget, { kind: 'structured-list' }>; value: string }
)
export type XiapackEditorFieldBinding =
  | ({ kind: 'flagToggle'; flag: string } & XiapackFlagKeys)
  | ({ kind: 'prefixedFlagEnum'; prefix: string; enum: string[] } & XiapackFlagKeys)
  | ({ kind: 'scalar'; key: string } & ({ type: 'bool' | 'number' | 'string' } | { type: 'enum'; enum: string[] }))
  | { kind: 'value'; key: string; widget: XiapackEditorFieldWidget }
export type XiapackEditorFieldContribution = {
  id: string
  objectKind: XiapackBuiltinObjectKind
  blockPath: string[]
  binding: XiapackEditorFieldBinding
  filePatterns: string[]
  labels: XiapackLabels
} & ({ validatorId: string; ruleIndex: number } | { validatorId?: never; ruleIndex?: never })

export type XiapackImageTemplateFrame = {
  photoRect?: [number, number, number, number]
  background?: string
  mask?: string
  overlay?: string
  desaturate?: number
  brightness?: number
  contrast?: number
  wear?: { asset: string; opacity: number }
}
export type XiapackImageTemplateOutput = {
  id: string
  size: [number, number]
  /** Align once, cycle the source images and frame styles, and export a horizontal strip. */
  animation?: { frameCount: number; fps: number; startMs?: number; endMs?: number
    overlayStep?: [number, number]; pan?: [number, number]; zoom?: number; flipX?: boolean; flipY?: boolean }
  frames?: XiapackImageTemplateFrame[]
} & ({ format: 'dds'; ddsPixelFormat?: 'bgra8' | 'a8r8g8b8' | 'bc1' | 'bc3' | 'r5g6b5' | 'a1r5g5b5'; mipmaps?: boolean }
  | { format: 'tga'; ddsPixelFormat?: never; mipmaps?: never })
export type XiapackImageTemplate = { id: string; labels: XiapackLabels; outputs: XiapackImageTemplateOutput[];
  editorSlot?: 'leader' | 'advisor' | 'radio' | 'flag' }

export type XiapackObjectProviderContribution = XiapackContribution & { filePatterns: string[]; objectType: string }
  & ({ source: 'ui'; indexDirectories?: never; extractor?: never }
    | { source: 'hoi4-ast-jsonpath'; indexDirectories?: string[]; idScope?: 'file';
        extractor: { nodes: string; id: string; title?: string; description?: string; snippet?: string } })

export interface XiapackScriptFieldRule {
  path: string[]
  keyPrefix?: string
  valuePrefix?: string
  valueSchema?: object | boolean
  valueType?: 'string' | 'number' | 'integer' | 'boolean' | 'block' | 'list'
  referenceKind?: string
  referenceLiterals?: string[]
  descriptions?: XiapackLabels
  supportedScopes?: string[]
  scopeContext?: { rootScope: string; containerDepth: number; evaluationKind?: 'effect' | 'trigger' | 'modifier' }
  editor?: { id: string; objectKind: XiapackBuiltinObjectKind | `${string}.${string}`; objectPathLength: number;
    labels: XiapackLabels; widget?: XiapackEditorFieldWidget }
}

type XiapackScriptBlockMemberPath = string | string[]
export type XiapackScriptBlockRequirement =
  ({ when: XiapackScriptBlockMemberPath; equals?: string; not?: boolean } | { when?: never; equals?: never; not?: never })
  & ({ field: XiapackScriptBlockMemberPath; forbids?: never } | { forbids: XiapackScriptBlockMemberPath; field?: never })
export interface XiapackScriptBlockRule {
  path: string[]
  requires?: XiapackScriptBlockRequirement[]
  uniqueKeys?: true | string[]
}

export interface XiapackScriptCompletion {
  id: string
  kind: 'effect' | 'trigger' | 'modifier'
  insertText: string
  aliases: Record<string, string[]>
  /** Replace the same kind and ID in this project while the package is active. */
  replace?: boolean
  /** UTF-16 offset in LF text. Omit to leave the caret at the end. */
  cursorOffset?: number
  explanation?: {
    effect: string
    text: Record<string, string>
    variable?: string
    temporaryVariable?: string
    variableArray?: { name: string; start: number; end: number; labels?: Record<string, string[]> }
  }
}

// A read-only Wasm evaluator sees a bounded set of requested facts.
export interface XiapackRuntimeEvaluator {
  id: string
  name: string
  scope?: string[]
  variables?: string[]
  flags?: string[]
  scalars?: string[]
  writeVariable?: string
  writeVariables?: string[]
  writeArrays?: string[]
  writeFlags?: string[]
  loadedFocusTree?: true
  readHistory?: (keyof XiapackCountryHistory)[]
}

export interface XiapackCountryHistory {
  popularities: Record<string, number | null>
  ruling_party: string | null
  ideas: string[] | null
  flags: string[] | null
  ownedStates: Array<{
    id: number
    manpower: number
    category: string | null
    controller: string | null
    buildings: Record<string, number>
    complete: boolean
  }>
}

export interface XiapackHistoryInput {
  kind: 'history'
  name: string
  tag: string
  history: Partial<XiapackCountryHistory>
  variables: Record<string, number | null>
  flags: Record<string, boolean | null>
  scalars: Record<string, number | null>
  writeVariables: string[]
  writeArrays: string[]
  writeFlags: string[]
  loadedFocusTree: boolean
}

export type XiapackRuntimeInput = XiapackHistoryInput | XiapackCommandInput
export interface XiapackCommandInput {
  kind: 'effect' | 'condition'
  name: string
  operator: string
  value: unknown
  tag: string
  scope: string[]
  variables: Record<string, number | string | null>
  flags: Record<string, boolean | null>
  scalars: Record<string, number | null>
}
export type XiapackRuntimeOutput =
  | boolean
  | 'unknown'
  | { setVariable: { name: string; value: number } }
  | {
      variables?: Record<string, number>
      arrays?: Record<string, (number | string)[]>
      flags?: Record<string, boolean | null>
      loadedFocusTree?: string | null
    }

/** A bounded declaration of exact YML keys that may use source-derived references. */
export interface XiapackLocalisationReferenceContribution {
  id: string
  keys: string[]
}

/** Input to xia_resolve_localisation. Only requested keys declared by this contribution are offered. */
export interface XiapackLocalisationReferenceInput {
  schema: 'xia.localisation.references.v1'
  id: string
  locale: string
  keys: string[]
}

/** A single-hop mapping to a different, existing YML entry in the requested language. */
export interface XiapackLocalisationReference {
  key: string
  targetKey: string
}

export interface XiapackLocalisationReferenceOutput {
  references: XiapackLocalisationReference[]
}

export type XiapackTextSymbolScope = 'localisation' | 'script'

/** Literal insertion. A closing delimiter wraps the selection or places the caret between the two strings. */
export interface XiapackTextSymbol {
  id: string
  labels: XiapackLabels
  scopes: [XiapackTextSymbolScope, ...XiapackTextSymbolScope[]]
  insertText: string
  closingText?: string
}

export interface XiapackAgentToolContribution {
  id: string
  title: string
  summary: string
  /** Inherits the package games by default. */
  games?: string[]
  conversationModes: ('casual' | 'workbench')[]
  readOnly: true
  inputSchema: { type: 'object'; [keyword: string]: unknown }
  runtime: { type: 'wasm' } | { type: 'objectProvider'; providerId: string }
}

/** Standard xia_agent_tool JSON ABI. The guest has no write imports. */
export interface XiapackAgentToolInput {
  toolId: string
  input: Record<string, unknown>
}

export interface XiapackAgentObjectQuery {
  query?: string
  limit?: number
  cursor?: string
}

export interface XiapackContributions {
  agentTools?: XiapackAgentToolContribution[]
  tutorials?: XiapackTutorialContribution[]
  textSymbols?: XiapackTextSymbol[]
  objectTypes?: XiapackContribution[]
  providers?: XiapackProviderContribution[]
  auditors?: XiapackAuditorContribution[]
  mapModes?: {
    id: string
    labels: XiapackLabels
    controls?: boolean
    editTool?: 'click' | 'brush' | 'rectangle'
    guiPreview?: { layers: import('./hoi4.js').XiapackGuiPreviewLayer[] }
  }[]
  implementations?: XiapackImplementationContribution[]
  writePolicies?: XiapackContribution[]
  objectProviders?: XiapackObjectProviderContribution[]
  hoi4Dialects?: (XiapackContribution & { filePatterns: string[]; validationMode: 'host-ast' | 'structural' })[]
  textTemplates?: { id: string; slot: 'hoi4.world.laws'; asset: string; labels: XiapackLabels; translations?: Record<string, Record<string, string>> }[]
  imageTemplates?: XiapackImageTemplate[]
  runtimeEvaluators?: XiapackRuntimeEvaluator[]
  localisationReferences?: XiapackLocalisationReferenceContribution[]
  localisationConflicts?: XiapackLocalisationConflictContribution[]
  scriptCompletions?: XiapackScriptCompletion[]
  /** mediaReceiver requires host.localFile.import and a standalone editor or an augment with a builtin object placement. */
  editors?: (XiapackContribution & { singleDocument?: boolean; summaries?: XiapackLabels } & (
    | { mediaReceiver?: never; launchFrom?: XiapackEditorSectionSlot[] }
    | { mediaReceiver: true; fileOpenMode: 'standalone'; builtin?: never; launchFrom?: XiapackEditorSectionSlot[] }
    | { mediaReceiver: true; fileOpenMode: 'augment'; launchFrom?: never; labels: XiapackLabels; filePatterns: string[];
        builtin: { objectKind: XiapackBuiltinObjectKind; placement: 'workspace.aside' | 'inspector' } }
  ))[]
  commands?: XiapackCommandContribution[]
  inlineTools?: XiapackInlineToolContribution[]
  editorFields?: XiapackEditorFieldContribution[]
  validators?: (XiapackContribution & { filePatterns: string[]; scriptFields?: XiapackScriptFieldRule[];
    blockProjection?: true;
    scriptBlocks?: XiapackScriptBlockRule[] } & ({ title: string } | { titleKey: string }))[]
  exporters?: (XiapackContribution & { filePatterns: string[] })[]
  backgroundTasks?: XiapackContribution[]
}

export type XiapackBackendExport = 'parse' | 'explain' | 'complete' | 'diagnose' | 'editorFields' | 'inlayHints' | 'evaluateRuntime' | 'resolveLocalisation' | 'renderInlineTool' | 'agentTool'
export interface XiapackModSupport {
  vanilla?: boolean
  mods?: (({ modId: string } | { workshopId: string } | { name: string })
    & { modId?: string; name?: string; workshopId?: string; version?: string })[]
}

/** The authoring shape. Validate patterns, bounds and version gates with the manifest Schema. */
export interface XiapackManifest {
  schema: 'xia.extension.package.v1'
  id: string
  name: string
  version: string
  publisher: string
  publisherKey?: string
  license: string
  apiVersion: XiapackApiVersion
  host: { minVersion: string; maxVersionExclusive?: string }
  games: string[]
  modSupport?: XiapackModSupport
  dependsOn?: XiapackDependency[]
  conflicts?: { id: string; versions?: string; reason: XiapackLabels }[]
  backend?: { module: string; exports: XiapackBackendExport[] }
  entrypoints: { ui?: string; worker?: string }
  permissions?: XiapackManifestPermission[]
  contributes?: XiapackContributions
}
