import type { XiapackJsonValue, XiapackUnsubscribe } from './index.js'
import type { XiapackSourceLayer } from './project.js'

export interface XiapackScenarioDate { year: number; month: number; day: number; hour: number }
export type XiapackEnvironmentLayerKind = 'current' | 'parent' | 'dlc' | 'game' | 'unknown'
export interface XiapackEnvironmentInfo {
  environmentSnapshotId: string
  bookmarkRevision: string
  bookmarkFailureCount: number
  gameVersion: string | null
  enabledDlcs: string[] | null
  dlcSource: 'launcher' | 'unknown'
  bookmarks: { id: string; date: XiapackScenarioDate | null; nameKey: string | null; isDefault: boolean; sourceLayer: XiapackEnvironmentLayerKind }[]
  /** Effective resource priority, highest first. */
  layers: { id: string; kind: XiapackEnvironmentLayerKind; name: string | null; readOnly: boolean; replacePaths: string[] }[]
}
export type XiapackHistoryQuery = { date: string; signal?: AbortSignal } &
  ({ tag: string; stateId?: never } | { stateId: number; tag?: never })
export type XiapackHistoryValue = { Scalar: string } | { Object: XiapackHistoryField[] } |
  { Array: string[] } | { List: XiapackHistoryValue[] }
export interface XiapackHistoryField { key: string; operator: string; value: XiapackHistoryValue }
export interface XiapackHistoryProjection {
  kind: 'country' | 'state'
  tag?: string
  stateId?: number
  date: XiapackScenarioDate
  environmentSnapshotId: string
  file: string
  sourceLayer: XiapackEnvironmentLayerKind
  sourceRevision: string
  dlcSource: XiapackEnvironmentInfo['dlcSource']
  operations: { base: XiapackHistoryField[]; dated: { date: string; fields: XiapackHistoryField[] }[] }
  facts: { unresolved: boolean; [key: string]: XiapackJsonValue }
}
export interface XiapackReferenceQuery {
  kind: 'variable' | 'flag' | 'array' | 'event' | 'decision' | 'focus' | 'idea' | 'sprite' | 'character' | (string & {})
  id: string
  access: 'read' | 'write'
  cursor?: string
  limit?: number
  signal?: AbortSignal
}
export interface XiapackReferencePage {
  environmentSnapshotId: string
  indexRevision: string
  access: XiapackReferenceQuery['access']
  status: 'ready' | 'indexing'
  complete: boolean
  items: { objectId: string; objectKind: string; file: string; sourceLayer: XiapackSourceLayer;
    objectLine: number; line?:number; pathBase?:'document'; fieldPath: number[]; operation: string; sourceRevision: string }[]
  nextCursor: string | null
}

export type XiapackEntityKind = 'country_tag' | 'idea' | 'focus' | 'event' | 'decision' | 'character' | 'technology' | 'ideology' | 'trait' | 'equipment'
export type XiapackCatalogKind = XiapackEntityKind | 'state' | 'sprite' | 'scripted_effect' | 'scripted_trigger' | 'scripted_localisation' | 'variable' | 'flag' | 'array' | 'modifier' | `${string}.${string}`
  | 'building' | 'resource' | 'state_category' | 'dynamic_modifier' | 'balance_of_power' | 'mio' | 'on_action'
  | 'decision_category' | 'equipment_module' | 'subunit'
export interface XiapackCatalogQuery {
  kind: XiapackCatalogKind
  query?: string
  cursor?: number
  limit?: number
  language?: string
  sourceLayers?: (XiapackSourceLayer | 'builtin')[]
  traitKinds?: string[]
  categories?: string[]
  writableOnly?: boolean
  initialIds?: string[]
  filterTag?: string
  signal?: AbortSignal
}
export interface XiapackCatalogItem {
  id: string
  title: string
  kind: XiapackCatalogKind
  sourceFile: string | null
  sourceLayer: XiapackSourceLayer | 'builtin'
  writable: boolean
  iconSprite?: string
  categories?: string[]
  definitionCount?: number
  key?: string
  label?: string
  valueType?: string
  precision?: number | null
}
export interface XiapackPage<T, Kind extends string = string> {
  schema: string
  environmentSnapshotId: string
  kind: Kind
  items: T[]
  nextCursor: number | null
  totalEstimate: number
}
export interface XiapackEntityPickerOptions { kind: XiapackEntityKind; multiple?: boolean; initialIds?: string[]; filterTag?: string; signal?: AbortSignal }
export interface XiapackEntitySelection { id: string; ids: string[]; title: string }

export type XiapackKnowledgeKind = 'effect' | 'trigger' | 'modifier' | 'scope'
export interface XiapackKnowledgeQuery {
  kind: XiapackKnowledgeKind
  query?: string
  scope?: string
  category?: string
  cursor?: number
  limit?: number
  signal?: AbortSignal
}
export interface XiapackKnowledgeItem {
  extensionId?:string
  version?:string
  id: string
  kind: XiapackKnowledgeKind
  category: string
  description: { 'en-US': string; 'zh-CN': string }
  acceptedScopes: string[]
  targetScope: string | null
  signature: XiapackJsonValue
  examples: string[]
}
export interface XiapackExplainFragmentOptions {
  source: string
  kind: 'effect' | 'trigger'
  scope?: 'country' | 'target_country' | 'state' | 'character' | 'unit_leader'
  locale?: string
  signal?: AbortSignal
}
export interface XiapackFragmentExplanation {
  schema: 'xia.hoi4.extension_fragment.v2'
  kind: 'effect' | 'trigger'
  scope: 'country' | 'state' | 'character'
  locale: string
  entries: XiapackJsonValue[]
  diagnostics: XiapackJsonValue[]
}

export interface XiapackAuthoringWritePlan { locale: string; keys: string[]; signal?: AbortSignal }
export interface XiapackLocalisationTarget {
  key: string
  file: string
  locale: string
  exists: boolean
  owned: boolean
  source: Pick<XiapackLocalisationValue, 'key' | 'value' | 'path' | 'line'> | null
}
export interface XiapackDisplayRead {
  locale: string
  keys: string[]
  /** Exact-language game display, including registered source-derived references. */
  exact?: boolean
  includePresentation?: boolean
  watch?: boolean
  includeColors?: boolean
  signal?: AbortSignal
}
export interface XiapackDisplayBatch {
  locales: string[]
  keys: string[]
  /** Exact-language game display, including registered source-derived references. */
  exact?: boolean
  includePresentation?: boolean
  signal?: AbortSignal
}
export interface XiapackLocalisationValue {
  key: string
  locale: string
  value: string
  /** Existing YML key used by an exact-language reference; key remains the requested key. */
  referenceKey?: string
  resolvedValue?: string
  dependencyKeys?: string[]
  path: string
  line: number
}
export interface XiapackLocalisationPresentation {
  key: string
  status: 'exact' | 'fallback' | 'missing'
  targetLocale: string
  resolvedLocale: string
  badge: string
  tooltip: string
}
export interface XiapackLocalisationResult {
  locale: string
  values: XiapackLocalisationValue[]
  colors?: Record<string, string>
  presentations?: XiapackLocalisationPresentation[]
}
export interface XiapackLocalisationChange { keys: string[]; locale: string; requestId?: string }

export interface XiapackStatePickerOptions { value?: number; initialTag?: string; multiple?: boolean; mode?: 'box'; signal?: AbortSignal }
export interface XiapackProvincePickerOptions { value?: number; stateId?: number; multiple?: boolean; mode?: 'path'; signal?: AbortSignal }
export interface XiapackStateSelection { stateId: number; stateIds: number[]; name?: string }
export interface XiapackProvinceSelection { provinceId: number; provinceIds: number[]; stateId?: number }
export interface XiapackMapOverlay {
  zIndex?: number
  id: string
  states?: { id: number; color: string }[]
  provinces?: { id: number; color: string }[]
  markers?: { provinceId: number; color: string; label?: string }[]
}
export interface XiapackMapContext {
  snapshot: import('./snapshots.js').XiapackSnapshot
  previewId?: string
  revision: string
  environmentSnapshotId: string
  date?: XiapackScenarioDate
  stateCount: number
  provinceCount: number
  countryCount: number
}
export interface XiapackMapState {
  id: number
  name?: string | null
  owner?: string | null
  controller?: string | null
  category?: string | null
  file: string
  sourceLayer: XiapackSourceLayer
  sourceRevision: string
  manpower: number
  localSupplies: number
  provinceIds: number[]
  resources: { id: string; amount: number }[]
  buildings: { id: string; amount: number }[]
  victoryPoints: { provinceId: number; value: number; name?: string | null }[]
  cores: string[]
  claims: string[]
  flags: string[]
  historyResolution: string
}
export interface XiapackMapEntities {
  state: XiapackMapState
  province: { id: number; stateId?: number; strategicRegionId?: number; victoryPoint?: number; victoryPointKey: string; kind: string; terrain: string; coastal: boolean }
  country: { tag: string; name: string; color?: number[]; capitalStateId?: number | null }
}
export type XiapackMapQueryKind = keyof XiapackMapEntities
export interface XiapackMapQuery<Kind extends XiapackMapQueryKind> {
  kind: Kind
  id?: Kind extends 'country' ? string : number
  revision?: string
  cursor?: number
  limit?: number
  signal?: AbortSignal
}
export interface XiapackMapPage<Kind extends XiapackMapQueryKind> {
  revision: string
  kind: Kind
  items: XiapackMapEntities[Kind][]
  total: number
  nextCursor: number | null
}
export interface XiapackMapTint { id: number; color: string; tooltip?: string }
export interface XiapackPackedColors { colors: Uint32Array; tips?: (string|null)[] }
export interface XiapackMapEdit {
  revision: string
  tool: 'click' | 'brush' | 'rectangle'
  provinceIds: number[]
  stateIds: number[]
  modifierKeys: { altKey: boolean; shiftKey: boolean; ctrlKey: boolean; metaKey: boolean }
}
export interface XiapackMapGroup {
  id: string
  label: string
  color: string
  stateIds?: number[]
  provinceIds?: number[]
}
export interface XiapackMapColors {
  /** Supply the complete, non-overlapping partition on the final chunk only. */
  groups?: XiapackMapGroup[]
  /** Transferred on publication. Each pair is an ID and 0xRRGGBBAA. */
  packedStates?: XiapackPackedColors
  packedProvinces?: XiapackPackedColors
  revision: string
  updateId: string
  sequence: number
  complete?: boolean
  states?: XiapackMapTint[]
  provinces?: XiapackMapTint[]
  legend?: { color: string; label: string }[]
  signal?: AbortSignal
}

export interface XiapackGuiControlPatch {
  /** Requires an explicit text value in this patch. */
  editableText?: boolean
  /** Requires an explicit tooltip value in this patch. */
  editableTooltip?: boolean
  visible?: boolean
  enabled?: boolean
  text?: string
  sprite?: string
  frame?: number
  progress?: number
  tooltip?: string
  x?: number
  y?: number
  scaleX?: number
  scaleY?: number
  rotation?: number
  clipRect?: [number, number, number, number]
  colorTint?: string
  secondaryProgress?: number
}
export interface XiapackGuiPreviewViewModel {
  controls?: Record<string, XiapackGuiControlPatch>
  dynamicLists?: Record<string, Record<string, XiapackGuiControlPatch>[]>
}
export interface XiapackEphemeralPreviewOverlay {
  gestureId: string
  state?: XiapackGuiPreviewState
  historyInput?: {
    history?: Record<string, XiapackJsonValue>
    scalars?: Record<string, number | null>
  }
}
export interface XiapackGuiPreviewState {
  flags?: Record<string, boolean>
  variables?: Record<string, number | string>
  arrays?: Record<string, (number | string)[]>
}
export type XiapackGuiEvent = 'click' | 'right_click' | 'control_click' | 'shift_click' | 'alt_click'
export interface XiapackScriptedGuiPreview {
  state?: XiapackGuiPreviewState
  scriptedGui?: { file: string; id: string }
  start?: { control: string; event?: XiapackGuiEvent }
}
export interface XiapackGuiPreviewLayer { file: string; window: string; viewModel?: XiapackGuiPreviewViewModel }
export type XiapackGuiParentWindowToken = string
interface XiapackGuiPreviewMetadata { label?: string; objectKey?: string; context?: { tag?: string; date?: string } }
type XiapackGuiPreviewMount = { decisionCategory?: { file: string; id: string } } & (
  | { parentWindowToken?: XiapackGuiParentWindowToken; parentWindowName?: never }
  | { parentWindowName: string; parentWindowToken?: never }
)
type XiapackGuiPreviewBindings = { control: string; text?: string; sprite?: string }[]
type XiapackAuthoredGuiLayer = Omit<XiapackGuiPreviewLayer, 'viewModel'> & { viewModel?: never }
export type XiapackGameGuiPreviewTarget = XiapackGuiPreviewMetadata & XiapackGuiPreviewMount & (
  | (XiapackGuiPreviewLayer & { mode?: 'plugin-driven'; layers?: never; bindings?: never; runtime?: never })
  | (XiapackAuthoredGuiLayer & { mode?: never; layers?: never; bindings?: XiapackGuiPreviewBindings; runtime?: XiapackScriptedGuiPreview })
  | ({ mode?: 'plugin-driven'; file?: never; window?: never; viewModel?: never } & (
      | { layers: XiapackGuiPreviewLayer[]; bindings?: never; runtime?: never }
      | { layers: [XiapackAuthoredGuiLayer, ...XiapackGuiPreviewLayer[]]; bindings?: XiapackGuiPreviewBindings; runtime: XiapackScriptedGuiPreview }
    ))
)
export interface XiapackGuiPreviewUpdate { targetId?: string; layerIndex?: number; viewModel: XiapackGuiPreviewViewModel }
export interface XiapackGuiPreviewContextChange { previewId: string; tag: string; date: string }
export type XiapackGuiInteraction = { previewId: string; layerIndex?: number; control: string } &
  ({ event: XiapackGuiEvent } | { event: 'text_edit'; field: 'text' | 'tooltip'; value: string }) &
  ({ listId: string; rowIndex: number } | { listId?: never; rowIndex?: never })

export interface XiapackMapClient {
  selectSnapshot(options: { source: 'opening' | 'save'; revision: string; signal?: AbortSignal }): Promise<XiapackMapContext | null>
  context(options?: { signal?: AbortSignal }): Promise<XiapackMapContext>
  query<Kind extends XiapackMapQueryKind>(options: XiapackMapQuery<Kind>): Promise<XiapackMapPage<Kind>>
  publishColors(options: XiapackMapColors): Promise<{ published: boolean; nextSequence: number }>
  openMode(options: { id: string; signal?: AbortSignal }): Promise<{ accepted: boolean }>
  focusState(options: { id: number; revision: string; signal?: AbortSignal }): Promise<{ accepted: boolean }>
  onModeVisibilityChanged(listener: (event:{active:boolean})=>void): ()=>void
  onModeChanged(listener: (context: XiapackMapContext) => void): XiapackUnsubscribe
  onEdit(listener: (edit: XiapackMapEdit) => void): XiapackUnsubscribe
  onModeClicked(listener: (event: { revision: string; provinceId: number; stateId?: number; countryTag?: string }) => void): XiapackUnsubscribe
  setOverlay(options: XiapackMapOverlay): Promise<{conflicts:number; zIndex:number}>
  clearOverlay(options: { id: string }): Promise<boolean>
  pickState(options?: XiapackStatePickerOptions): Promise<XiapackStateSelection | null>
  pickProvince(options?: XiapackProvincePickerOptions): Promise<XiapackProvinceSelection | null>
}

export interface XiapackGuiClient {
  setPreview(target: XiapackGameGuiPreviewTarget | null, options?: { revision: string }): Promise<{ registered: boolean; previewId?: string }>
  setPreviewOverlay(overlay: XiapackEphemeralPreviewOverlay): Promise<{ accepted: boolean }>
  clearPreviewOverlay(gestureId: string): Promise<{ cleared: boolean }>
  updatePreviewViewModel(options: XiapackGuiPreviewUpdate): Promise<{ updated: boolean; previewId: string }>
  onInteraction(listener: (event: XiapackGuiInteraction) => void): XiapackUnsubscribe
  onContextChanged(listener: (event: XiapackGuiPreviewContextChange) => void): XiapackUnsubscribe
}
