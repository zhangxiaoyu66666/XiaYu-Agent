export function defineFluentTextControls({ TextInput, textInputDefinition, TextArea, textAreaDefinition }: {
    TextInput: any;
    textInputDefinition: any;
    TextArea: any;
    textAreaDefinition: any;
}): void;
export function installFluentNativeControlBridge(registry?: CustomElementRegistry): Promise<[boolean, boolean]>;
export function fluentNativeControl(element: any): any;
export function fluentTextControlHost(element: any): any;
export function readFluentTextControlValue(element: any): string;
export function writeFluentTextControlValue(element: any, value: any): any;
export function setFluentControlValidity(element: any, message?: string): boolean;
export const FLUENT_TEXT_CONTROL_SELECTOR: "fluent-text-input, fluent-textarea";
