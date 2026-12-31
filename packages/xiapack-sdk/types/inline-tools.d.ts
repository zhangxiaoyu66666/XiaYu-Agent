import type { XiapackLabels } from './manifest.js'

export type XiapackEditScope = 'caret' | 'block'

export type XiapackInlineToolTrigger =
  | ({ kind: 'mention'; aliases?: string[]; valueKinds?: string[]; assignmentKeys?: string[] } &
    ({ mention: string; mentions?: Record<string, string> } | { mention?: string; mentions: Record<string, string> }))
  | ({ kind: 'valuePicker' } & ({ valueKinds: [string, ...string[]]; assignmentKeys?: string[] } | { valueKinds?: string[]; assignmentKeys: [string, ...string[]] }))
  | { kind: 'codeAction' | 'scriptEditorToolbar'; valueKinds?: string[]; assignmentKeys?: string[] }

export type XiapackInlineTarget = 'widget' | 'form' | 'host:map.state' | 'host:map.province' | 'host:gfx.sprite'
export type XiapackWidgetPresentation = 'popover' | 'modal' | 'drawer'
export type XiapackInlineFieldKind = 'text' | 'number' | 'boolean' | 'select' | 'country_tag' | 'state' | 'state_multi'
  | 'province' | 'province_multi' | 'character' | 'idea' | 'focus' | 'ideology' | 'gfx' | 'color'

type InlineMapPicker<Mode extends 'box' | 'path', Multiple extends boolean = boolean> = {
  multiple?: Multiple
  mode?: Mode
}

type InlineMapField<Kind extends string, Mode extends 'box' | 'path'> =
  | { kind: Kind; default?: number; picker?: InlineMapPicker<Mode, false> }
  | { kind: `${Kind}_multi`; default?: number[]; picker?: InlineMapPicker<Mode, true> }

export type XiapackInlineField = {
  id: string
  labels: XiapackLabels
  description?: string | XiapackLabels
  placeholder?: string | XiapackLabels
  optional?: boolean
} & (
  | { kind: 'number'; default?: number; min?: number; max?: number; step?: number }
  | { kind: 'boolean'; default?: boolean }
  | { kind: 'select'; default?: string; options: { value: string; labels: XiapackLabels }[] }
  | InlineMapField<'state', 'box'>
  | (InlineMapField<'province', 'path'> & { picker?: { stateId?: number } })
  | { kind: 'text' | 'country_tag' | 'character' | 'idea' | 'focus' | 'ideology' | 'gfx' | 'color'; default?: string }
)

export type XiapackInlineForm = {
  fields: XiapackInlineField[]
} & (
  | { template: string; wrapScopeField?: string; formatter?: never }
  | { formatter: 'backend'; template?: never; wrapScopeField?: never }
)

export type XiapackInlineToolContribution = {
  id: string
  labels: XiapackLabels
  descriptions?: XiapackLabels
  icon?: 'edit' | 'map' | 'flag' | 'sparkle' | 'sliders' | 'people' | 'coins' | 'document'
  category?: 'general' | 'map' | 'country' | 'economy' | 'politics' | 'object'
  filePatterns: string[]
  scopes?: ('effect' | 'trigger' | 'syntax' | 'modifier' | 'localisation')[]
  editScope?: XiapackEditScope
  trigger: XiapackInlineToolTrigger
} & (
  | { target: 'widget'; widget?: { presentation: XiapackWidgetPresentation; width?: number; height?: number } }
  | { target: 'form'; form: XiapackInlineForm }
  | { target: 'host:map.state'; picker?: InlineMapPicker<'box'>; insertTemplate?: string }
  | { target: 'host:map.province'; picker?: InlineMapPicker<'path'>; insertTemplate?: string }
  | { target: 'host:gfx.sprite'; picker?: { multiple?: false }; insertTemplate?: string }
)
