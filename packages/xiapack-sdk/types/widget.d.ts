import type { XiapackJsonValue, XiapackRange } from './index.js'
import type { XiapackEditScope } from './inline-tools.js'
import type { XiapackProjectLanguage } from './document.js'
import type { XiapackDraftFile } from './project.js'

export interface XiapackWidgetEditorContext {
  file: string
  countryTag?: string
  scopePath?: string[]
  indentation?: string
  selectedText?: string
  objectKind?: string
  objectId?: string
  field?: string
  expectedKind?: string
  assignmentKey?: string
  blockKeys?: string[]
  initialText?: string
  /** JSON object supplied by a Wasm openInlineTool action. */
  initialArgs?: Record<string, XiapackJsonValue>
  editScope: XiapackEditScope
  blockRange?: XiapackRange
  blockText?: string
}
export interface XiapackWidgetContext {
  extensionId: string
  version: string
  toolId: string
  language: string
  projectLanguage: XiapackProjectLanguage
  editorContext: XiapackWidgetEditorContext
}
export interface XiapackRenderInlineToolInput {
  toolId: string
  values: Record<string, string | number | boolean | number[]>
  editorContext: XiapackWidgetEditorContext
}
export interface XiapackRenderInlineToolResult {
  insertText: string
  /** UTF-16 offset within insertText, defaulting to the end. */
  cursorOffset?: number
  companionDraft?: Exclude<XiapackDraftFile, { kind: 'gfx' }>[]
}
export type XiapackWidgetProposal = XiapackRenderInlineToolResult &
  ({ replaceScope: 'block'; replaceRange?: never } | { replaceScope?: 'caret'; replaceRange?: XiapackRange })
export interface XiapackWidgetClient {
  context(): Promise<XiapackWidgetContext>
  submit(proposal: XiapackWidgetProposal): Promise<true>
  cancel(reason?: string): Promise<true>
}
