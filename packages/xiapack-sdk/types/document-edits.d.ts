import type { XiapackDocumentObjectKey } from './document.js'
export { documentAffectedObjectBindings } from './document.js'

export interface SourceRange { from: number, to: number }
export interface SourceEdit extends SourceRange { insert: string }
export type CoordinateUnit = 'utf8' | 'utf16'
export function documentSourceEdit(before: string, after: string): SourceEdit
export function applyDocumentSourceRanges(source: string, ranges: readonly SourceEdit[], coordinateUnit?: CoordinateUnit): string
export function projectDocumentSourceRanges(source: string, ranges: readonly SourceEdit[], coordinateUnit?: CoordinateUnit):
  { source: string, edits: SourceEdit[], lineDelta: number }
export function translateDocumentSourceRange(before: string, after: string, selection: SourceRange, ranges: readonly SourceEdit[], options?: { ownInput?: boolean }): SourceRange
export function documentObjectKey(kind: string, object: XiapackDocumentObjectKey, options?: { sourceKey?: string, scope?: string }): string
export function mergePreservedNestedCollection<T extends object, K extends keyof T>(previous: T, updated: T, collection: string, field?: K): T[K]
export function isUtf16Boundary(text: string, offset: number): boolean
