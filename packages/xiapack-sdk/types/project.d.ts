import type { XiapackJsonValue, XiapackTextEdit } from './index.js'

export type XiapackProjectScope = 'project' | 'effective'
export type XiapackSourceLayer = 'project' | 'parent' | 'dlc' | 'game'
export interface XiapackReadOptions { signal?: AbortSignal }
export interface XiapackScopedFile extends XiapackReadOptions { file: string; scope?: XiapackProjectScope }
export interface XiapackTextReadOptions extends XiapackScopedFile { sourceOnly?: boolean }
export interface XiapackListFilesOptions extends XiapackReadOptions { scope?: XiapackProjectScope; cursor?: string; limit?: number }
export interface XiapackProjectFile { file: string; sourceLayer: XiapackSourceLayer; writable: boolean; bytes: number; modifiedAtMs: number }
export interface XiapackProjectFilePage { items: XiapackProjectFile[]; nextCursor: string | null }
export interface XiapackWorkingTextVersion {
  documentId: number
  revision: number
  contentVersion: number
  savedRevision: number
  dirty: boolean
}
export interface XiapackProjectObject {
  id: string
  kind: string
  [field: string]: XiapackJsonValue | undefined
}
export interface XiapackProjectTextSnapshot {
  file: string
  content: string
  bytes: number
  fingerprint: string
  format: XiapackJsonValue
  sourceLayer: XiapackSourceLayer
  writable: boolean
  objects: XiapackProjectObject[]
  sourceNodes?: XiapackSourceNode[]
  ast?: XiapackJsonValue
  document?: XiapackWorkingTextVersion
  navigationHandle?: string
  workspaceHandle?: string
}
export interface XiapackParsedDocument { bytes: number; ast: XiapackJsonValue }
export interface XiapackSourceNode {
  key: string; operator: string; start: number; end: number
  occurrence?: number
  valueStart: number; valueEnd: number; blockOpen?: number; blockClose?: number
  children: XiapackSourceNode[]
}
export interface XiapackSourceBlockSelection {
  rootKey: string
  field: string
  values: string[]
}
export interface XiapackBlockEdit {
  path: { key: string; occurrence?: number }[]
  change: { kind: 'scalar'; value: string } | { kind: 'block'; body: string } | {
    kind: 'appendBlock'; body: string
    relativeTo?: { field: { key: string; occurrence?: number }; after?: boolean }
  } | { kind: 'remove' }
  createParents?: boolean
}
export interface XiapackBlobRef { blobHandle: string; bytes: number; sha256: string }
export interface XiapackBinarySnapshot {
  file: string
  offset: number
  bytes: number
  totalBytes: number
  nextOffset: number | null
  fingerprint: string
  sourceLayer: XiapackSourceLayer
  writable: boolean
  base64: string
}
export interface XiapackBinaryReadOptions extends XiapackScopedFile { offset?: number; limit?: number }
type XiapackDraftTarget = { file: string; expectedFingerprint?: string }
export type XiapackGfxRegistration = { onExisting?: 'error' | 'replace' } & (
  | { kind: 'frameAnimatedSpriteType'; name: string; texture: string; noOfFrames: number; animationRateFps: number;
      looping?: boolean; playOnShow?: boolean; pauseOnLoop?: number; alwaysTransparent?: boolean; effectFile?: string }
  | { kind: 'maskedShieldType'; name: string; textureFile1: string; textureFile2: string; effectFile: string }
  | { kind: 'corneredTileSpriteType'; name: string; texture: string; size: [number,number]; borderSize: [number,number]; tilingCenter?: boolean }
  | { kind: 'spriteType'; name: string; texture: string; noOfFrames?: number }
  | { kind: 'progressBarType'; name: string; textureFile1: string; textureFile2: string; size: [number, number];
      effectFile: string; horizontal: boolean })
export type XiapackDraftFile =
  | (XiapackDraftTarget & { kind?: 'text' } & ({ content: string; edits?: never } | { edits: XiapackTextEdit[]; content?: never }))
  | (XiapackDraftTarget & { kind: 'binary' } & ({ blobHandle: string; base64?: never } | { base64: string; blobHandle?: never }))
  | (XiapackDraftTarget & { kind: 'gfx'; registrations: XiapackGfxRegistration[] })
  | { kind: 'localisation'; expectedLocale?: string; entries: XiapackLocalisationDraftEntry[] }
export interface XiapackLocalisationDraftEntry { key: string; value: string; relatedKey?: string; createOnly?: boolean }
export interface XiapackDraftFilePreview {
  file: string
  changed: boolean
  beforeBytes: number
  afterBytes: number
  beforeFingerprint: string
  afterFingerprint: string
  previewToken: string
  diff: string
}
export type XiapackDraftResult =
  | { committed: true; files: string[] }
  | { committed: false; cancelled?: boolean; files?: XiapackDraftFilePreview[]; changed?: boolean; diff?: string; previewToken?: string; localisationFiles?: string[] }

export interface XiapackProjectClient {
  createOverrides(options: { files: {file:string; kind?:'text'|'binary'}[]; signal?:AbortSignal }): Promise<{files:{file:string;created:boolean;writable:boolean;cancelled?:boolean}[];cancelled:boolean}>
  createOverride(options: { file: string; kind?:'text'|'binary'; signal?: AbortSignal }): Promise<{ file: string; created: boolean; writable: boolean; cancelled?: boolean }>
  readText(file: string, options?: Omit<XiapackTextReadOptions, 'file'>): Promise<XiapackProjectTextSnapshot>
  readText(options: XiapackTextReadOptions): Promise<XiapackProjectTextSnapshot>
  listFiles(options?: XiapackListFilesOptions): Promise<XiapackProjectFilePage>
  readBinary(file: string, options?: Omit<XiapackBinaryReadOptions, 'file'>): Promise<XiapackBinarySnapshot>
  readBinary(options: XiapackBinaryReadOptions): Promise<XiapackBinarySnapshot>
  parseDocument(file: string, content: string, options?: XiapackReadOptions): Promise<XiapackParsedDocument>
  projectBlocks(options: XiapackReadOptions & { file: string; content: string; validatorId: string; edits?: XiapackBlockEdit[]; selection?: XiapackSourceBlockSelection }):
    Promise<XiapackParsedDocument & { sourceNodes: XiapackSourceNode[]; edits?: { from: number; to: number; insert: string }[] }>
}
