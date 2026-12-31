import type { XiapackLocalisationPresentation } from './hoi4.js'

export function applyLocalisationPresentation(
  element: HTMLElement,
  presentation: XiapackLocalisationPresentation | null,
  options?: {
    fieldHost?: HTMLElement
    optional?: boolean
    bindTooltip?: (indicator: HTMLElement) => () => void
  }
): void

export function localisationIconTokenToIcon(token: string): string;
export function matchInlineIcon(text: string, index: number): any;
export function matchInlineColor(text: string, index: number): any;
/** Inline display only. Keep the original value for authoring and round trips. */
export function localisationInlineParts(value: string): {
    sprite: string;
    token: string;
}[];
