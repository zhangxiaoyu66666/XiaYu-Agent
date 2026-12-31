import type { XiapackSaveOptions } from './index.js'

export type XiapackSaveSnapshot = Readonly<{
  source: 'save'
  date: string
  revision: string
  saveHandle: string
}>
export type XiapackSnapshot = Readonly<{ source: 'opening'; revision: string; date: string }> | XiapackSaveSnapshot
export type XiapackWorldKind = 'subjects' | 'variables' | 'flags' | 'arrays'
export type XiapackWorldQuery = Omit<XiapackSaveOptions, 'cursor' | 'tag'> & {
  scope: 'country' | 'state'
  subjectId?: string
  kind?: XiapackWorldKind
  names?: string[]
  cursor?: string
}
type Subject = { id: string } | { id: number; owner: string | null; controller: string | null }
export type XiapackWorldPage = {
  schema: 'xia.hoi4.debug.save.v3'
  snapshot: XiapackSaveSnapshot
  player: string
  scope: 'country' | 'state'
  nextCursor: string | null
} & (
  | { kind: 'subjects'; rows: Subject[] }
  | { kind: 'variables'; rows: (Subject & { name: string; value: number })[] }
  | { kind: 'flags'; rows: (Subject & { name: string; value: number | null; date: string | null })[] }
  | { kind: 'arrays'; rows: (Subject & { name: string; offset: number; length: number; values: (string | number)[] | null })[] }
)

export interface XiapackStepInputs {
  variables?: Record<string, number | null>
  flags?: Record<string, boolean | null>
  scalars?: Record<string, number | null>
}
export type XiapackStepRequest = {
  subjectId: string
  steps: number
  timeoutMs?: number
  signal?: AbortSignal
} & (
  | { snapshot: Extract<XiapackSnapshot, { source: 'opening' }>; inputs?: XiapackStepInputs }
  | { snapshot: XiapackSaveSnapshot; inputs?: never }
) & (
  | { scope: 'country' | 'state'; script: string; writes: string[]; evaluatorId?: never; value?: never }
  | { scope: 'country'; evaluatorId: string; value?: string; script?: never; writes?: never }
)
export type XiapackStepResult = {
  source: 'script'
  base: Pick<XiapackSnapshot, 'source' | 'revision' | 'date'>
  stepsCompleted: number
  unknown: string[]
} & (
  | { complete: true; variables: Record<string, number>; reason: null }
  | { complete: false; variables: null; reason: 'timeout' | 'cancelled' | 'unknownInput' | 'instructionLimit'
      | 'inputLimit' | 'invalidArithmetic' | 'invalidOutput' | 'unsupportedEffect' | 'undeclaredWrite'
      | 'evaluatorFailed' | 'outputLimit' }
)
