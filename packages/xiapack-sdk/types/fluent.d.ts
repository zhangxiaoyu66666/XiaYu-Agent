export {
  renderProgressRing,
  createProgressRingElement,
  syncProgressRing,
  renderProgressLabel,
  syncProgressLabel,
} from './ui-controls.js'

export interface XiapackFluentChoice {
  value: string
  label: string
}

export type XiapackFluentTextControl = HTMLElement & {
  value?: string
  control?: HTMLInputElement | HTMLTextAreaElement
  controlEl?: HTMLInputElement | HTMLTextAreaElement
  setCustomValidity?: (message: string) => void
}

export function installXiapackFluentTheme(): () => void
export function isFluentDropdownSyncing(dropdown: HTMLElement | null | undefined): boolean
export function fluentDropdownValue(dropdown: HTMLElement | null | undefined): string
export function setFluentDropdownValue(dropdown: HTMLElement | null | undefined, value?: string): boolean
export function updateFluentDropdownOptions(dropdown: HTMLElement, choices: XiapackFluentChoice[], selected?: string): void
export function fluentNativeControl(element: XiapackFluentTextControl | null | undefined): XiapackFluentTextControl | null
export function readFluentTextControlValue(element: XiapackFluentTextControl | null | undefined): string
export function setFluentControlValidity(element: XiapackFluentTextControl | null | undefined, message?: string): boolean
export function writeFluentTextControlValue(element: XiapackFluentTextControl | null | undefined, value: string): XiapackFluentTextControl | null
