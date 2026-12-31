import type { XiapackInlineForm } from './manifest.js'

type Field = { id: string; kind: string }
type Values = Record<string, string | boolean | number | Array<string | number> | null | undefined>

export function validateInlineTemplate(template: string, fields: readonly Field[], options?: { picker?: boolean }): void
export function renderInlineTemplate(form: XiapackInlineForm, values: Values, indentation?: string): string
export function renderPickerTemplate(template: string | undefined, ids: readonly (string | number)[], indentation?: string): string
