export function escapeHtml(value: unknown): string;
export interface ProgressRingOptions { className?: string }
export function renderProgressRing(options?: ProgressRingOptions): string;
export function createProgressRingElement(document: Document, options?: ProgressRingOptions): HTMLSpanElement;
export function syncProgressRing(host: Element | null | undefined, active: boolean, options?: ProgressRingOptions): HTMLSpanElement | undefined;
export function renderProgressLabel(label: unknown, active?: boolean): string;
export function syncProgressLabel(host: Element | null | undefined, label: unknown, active?: boolean): void;

export function uiControlGeometry(node: any, window: any): {};
export function describeUiControl(node: any, ref: any, options: {
    window: Window;
    disabled: (node: Element) => boolean;
    value?: unknown;
    native?: any;
    labelFallback?: any;
}): {
    checked?: any;
    validity?: {
        [k: string]: boolean;
    } | undefined;
    validationMessage?: string | undefined;
    options?: {
        value: string;
        label: string;
        disabled: any;
        selected: boolean;
    }[] | undefined;
    optionsTruncated?: boolean | undefined;
    value?: string | undefined;
    valueTruncated?: boolean | undefined;
    ref: any;
    tag: any;
    label: string;
    attributes: any;
    disabled: any;
};
export function dispatchUiFormOperation(node: any, input: any, options: {
    window: Window;
    native?: any;
    writeValue?: ((node: any, value: any) => void) | undefined;
    setSelect?: ((node: any, value: any) => void) | undefined;
    disabled?: ((node: Element) => boolean) | undefined;
}): void;
