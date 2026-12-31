import type { XiapackJsonValue, XiapackRange, XiapackTextEdit } from './index.js'
import type { XiapackWorkingTextVersion } from './project.js'

export interface XiapackEditorDocument extends XiapackWorkingTextVersion {
  file: string
  content: string
  ownerScope: XiapackJsonValue
  sourceFingerprint: string
  inheritedSource: boolean
  scope: XiapackDocumentScope
}
/** Whole current document, a native object identity, or an exact localisation destination. */
export type XiapackDocumentKeyBinding = { documentId: number; objectKind?: never; objectKey?: never }
  | { documentId: number; objectKind: string; objectKey: string }
  | { file: string; locale: string; key: string }
export type XiapackDocumentKey = { objectKind: string; objectKey: string } | { locale: string; key: string }
export interface XiapackDocumentScopeMember {
  documentId: number
  file: string
  dirty: boolean
  documentDirty: boolean
  fileDirty: boolean
  boundKeys?: XiapackDocumentKey[]
  dirtyKeys: XiapackDocumentKey[]
}
export interface XiapackDocumentScope {
  dirty: boolean
  canUndo: boolean
  canRedo: boolean
  documents: XiapackDocumentScopeMember[]
}
export interface XiapackDocumentKeyDeclaration {
  documentId: number
  revision: number
  bindings: XiapackDocumentKeyBinding[]
}
export interface XiapackProjectLanguage {
  interfaceLanguage: string
  displayLanguage: string
  targetLanguage: string
  displayLocale: string
  targetLocale: string
}
export interface XiapackEditorContext {
  opening?: import('./manifest.js').XiapackOpeningContext
  game: string
  extensionId: string
  version: string
  language: string
  projectLanguage: XiapackProjectLanguage
  editorId: string
  launchFile?: string
  file: string
  fileKind: string
  persistenceProfile: string
  sourceSnapshot: XiapackJsonValue
  supportsScriptEditor?: boolean
  supportsEmbeddedScriptEditor?: boolean
  supportsScriptFieldAi?: boolean
  supportsLocalisationEditor?: boolean
  mapModeId?: string
  supportsGfxSpritePicker?: boolean
  supportsGfxSpritePreviews?: boolean
  supportsGameGuiPreview?: boolean
  supportsScriptedGuiPreview?: boolean
  countryContent?: XiapackJsonValue
  navigationHandle?: string
  documentDraft: XiapackEditorDocument | { file: string; content: string; readOnly: boolean; candidatePreview: boolean } | null
}
export interface XiapackDocumentChangeIntent {
  coordinateSystem: 'utf16'
  edits: XiapackTextEdit[]
  wholeDocument?: true
  [metadata: string]: unknown
}
export interface XiapackDocumentUpdate extends XiapackDocumentChangeIntent {
  file: string
  documentId: number
  revision: number
  requestId: string
  ownerScope: XiapackJsonValue
}
export interface XiapackDocumentObjectKey {
  id?: string
  inputObjectId?: string
  objectKey?: string
  sourceKey?: string
  sourceId?: string
  sourceOccurrence?: number
  occurrence?: number
  sourceCategoryKey?: string
  sourceCategoryId?: string
}
export interface XiapackDocumentObjectEffect {
  objectKind: string
  objectKey?: string
  previousObjectKey?: string
  objectId?: string
  previousObjectId?: string
  inputObjectId?: string
  action: string
  updatedDto?: { ast?: XiapackJsonValue; source?: string; [field: string]: XiapackJsonValue | undefined }
  projectionError?: string
}
export interface XiapackDocumentChange {
  documentId: number
  previousDocumentId?: number
  file: string
  revision: number
  fromRevision?: number
  savedRevision: number
  dirty: boolean
  scope?: XiapackDocumentScope
  requestId?: string
  transactionId?: string
  historyAction?: 'undo' | 'redo'
  localHistory?: boolean
  changedRanges?: (XiapackRange & { text: string })[]
  coordinateUnit?: 'utf8'
  affected?: XiapackDocumentObjectEffect[]
  localisationEntries?: { key: string; [field: string]: XiapackJsonValue | undefined }[]
  sourceActivation?: { documentId: number; revision: number; content: string }
  metadataOnly?: boolean
  supportingOnly?: boolean
  sourceAlreadyApplied?: boolean
  identitiesOnly?: boolean
}
export interface XiapackDocumentState {
  documentId: number
  file: string
  revision: number
  savedRevision: number
  dirty: boolean
  scope?: XiapackDocumentScope
  pending: number
  unpublished: boolean
  viewFault: boolean
  projectionFault: boolean
}
export interface XiapackDocumentInputBoundary {
  requestId: string
  documentId: number
  deadlineUtc: number
  reason: string
}
export interface XiapackDocumentInputResult {
  requestId: string
  documentId: number
  result: 'flushed' | 'reset' | 'failed'
  code?: string
}
export interface XiapackDocumentBindOptions<Location = unknown> {
  document: XiapackEditorDocument
  onChanged(event: XiapackDocumentChange, projection: {
    isCurrent(): boolean
    publishSource(apply: () => void): boolean
    historyView(): Location | undefined
    authoritative: true
  }): void | Promise<void>
  onState(state: XiapackDocumentState): void
  onFlush(event: XiapackDocumentInputBoundary & { isCurrent(): boolean }): void | boolean | Promise<void | boolean>
  onReset(event: XiapackDocumentInputBoundary & { isCurrent(): boolean; authoritative: true; acceptedDocument?: XiapackEditorDocument }): void | Promise<void>
  onError?(error: Error): void
  viewHistory?: { capture(): Location; matches(current: Location, expected: Location): boolean; navigationRevision(): number }
}
export interface XiapackDocumentBinding {
  readonly isApplyingHistory: boolean
  declareKeys(bindings: XiapackDocumentKeyBinding[]): Promise<XiapackDocumentScope>
  update(intent: XiapackDocumentChangeIntent): Promise<XiapackDocumentChange>
  updateSource(before: string, after: string): Promise<XiapackDocumentChange>
  applySourceChanges(source: string, event: XiapackDocumentChange): string
  objectKey(kind: string, object: XiapackDocumentObjectKey): string
  flush(): Promise<XiapackDocumentChange | void>
  dispose(): void
}

export function documentAffectedObjectBindings<ObjectType extends XiapackDocumentObjectKey, Effect extends XiapackDocumentObjectEffect>(
  objects: readonly ObjectType[], effects: readonly Effect[], kind: string,
  options?: { allowAliases?: boolean; identity?: (kind: string, object: ObjectType) => { key: string; bound: boolean } },
): { effect: Effect; beforeObject: ObjectType | null; beforeObjects: ObjectType[]; previousId?: string }[]

export interface XiapackViewHistoryIdentity {
  transactionId?: string
  historyAction?: 'undo' | 'redo'
  sessionId?: string | number | object
}
export interface XiapackViewBookmark<Value, Target extends object> {
  target: WeakRef<Target>
  before: Value
  after: Value
  viewKey?: unknown
}
export interface XiapackDocumentViewHistory<Value, Target extends object> {
  record(identity: XiapackViewHistoryIdentity, change: {
    target: Target
    before: Value
    after: Value
    viewKey?: unknown
    continues?(previous: XiapackViewBookmark<Value, Target>): boolean
  }, channel?: string): void
  find(identity: XiapackViewHistoryIdentity, target: Target, channel?: string): XiapackViewBookmark<Value, Target> | undefined
  refreshBefore(identity: XiapackViewHistoryIdentity, target: Target, bookmark: XiapackViewBookmark<Value, Target> | undefined, value: Value, channel?: string): void
  refreshAfter(identity: XiapackViewHistoryIdentity, target: Target, bookmark: XiapackViewBookmark<Value, Target> | undefined, value: Value, channel?: string): void
  restore(identity: XiapackViewHistoryIdentity, target: Target, matches: (from: Value, to: Value, bookmark: XiapackViewBookmark<Value, Target>) => boolean, channel?: string): Value | undefined
}
export function createDocumentViewHistory<Value = unknown, Target extends object = object>(options?: { limit?: number }): XiapackDocumentViewHistory<Value, Target>
